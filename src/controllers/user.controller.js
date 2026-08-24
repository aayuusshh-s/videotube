import { asyncHandler } from "../utils/asyncHandler.js";
import {apiError} from "../utils/ApiError.js"
import {User} from "../models/user.model.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"
import { apiResponse } from "../utils/apiResponse.js";
import jwt from "jsonwebtoken";

const { JsonWebTokenError } = jwt;

const generateAccessAndRefreshTokens = async (userId)=>{
    try{
        const user = await User.findById(userId)
        const refreshToken = user.generateRefreshToken();
        const accessToken = user.generateAccessToken();

        user.refreshToken=refreshToken;
        user.save({validateBeforeSave:true}) //only this is send

        return {refreshToken,accessToken}
    }catch(error){
        throw new apiError (500,"something went wrong while gen ref and acc token")
    }
}

const registerUser = asyncHandler( async (req, res) => { //async for additional wait
    // algorithm of creating user
    //get user details from frontend 
    //validation - not empty
    //check if user exist or not:username or email
    //check for image or avatar
    //upload them to cloudinary,avatar
    //create object data create entry call
    //remove pass and refresh token from res
    //check for user creation
    //return ans


    const{fullName,email,username,password}=req.body;
    // console.log(email);
    // if(fullName ==""){
    //     throw new apiError(400,"fullName is req")
    // } for other also
   if (
    [fullName, email, username, password].some((field) => {
        return field?.trim() === "";
    })
    ) {
    throw new ApiError(400, "All fields are required");
    }
    //validation

    const existedUser = await User.findOne({
            $or : [{username},{email}]
       })
       if(existedUser){
        throw new apiError (409,"username already exist")
       }
       console.log(req.files)
    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    //use classic if else 


    if(!avatarLocalPath){
        throw new apiError(400,"avatar is req")
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath)
    const coverImage = await uploadOnCloudinary(coverImageLocalPath)
    if(!avatar){
        throw new apiError(400,"avatar file is req")
    }

    const user = await User.create({
        fullName,
        avatar:avatar.url ,
        coverImage:coverImage?.url || "",
        password,
        username:username.toLowerCase(),
        email
    })

    const createdUser=await User.findById(user._id).select(
        "-password -refreshToken" //space btw 2 fields
    ) //check wherether user created or not

    if(!createdUser){
        throw new apiError(500,"something went wrong while creating user")
    }
    return res.status(201).json(
        /*createdUser (can be used)*/
        new apiResponse(200,createdUser,"user registered successfully")
    )
    

});

const loginUser = asyncHandler(async (req,res)=>{
    //req body ->data
    //username  
    //find the user
    //pass check 
    //accesss and refresh token
    //send cookies

    const {password,email,username}=req.body
    if(!password && !email ){
        throw new apiError(400,"username or email is req");
    }
    const user=await User.findOne({
        $or : [{username},{email}]
    })
    if(!user){
        throw new apiError(404,"user not found")
    }
    const isPasswordValid=await user.isPasswordCorrect(password);
    if(!isPasswordValid){
        throw new apiError(401,"incorrect password") 
    }
    const{accessToken,refreshToken}=await generateAccessAndRefreshTokens(user._id)

    const loggedInUser = await User.findById(user._id)
    .select("-password -refreshToken");

    const options ={
        httpOnly :true,
        secure:true
    }
    return res.status(200)
    .cookie("accessToken",accessToken,options)
    .cookie("refreshToken",refreshToken,options)
    .json(
        new apiResponse(200,{
            user:loggedInUser,accessToken,refreshToken
        },"user logged in successfully")
    )
})

const logoutUser = asyncHandler(async (req,res)=>{
    //cookie remove
    //refresh token reset
    //work of middleware starts
    User.findByIdAndUpdate(
        req.user._id,{
            $set:{
                refreshToken:undefined
            }
        },
            {
                new:true
            }
    )
    const options ={
        httpOnly :true,
        secure:true
    }
    return res.status(200)
    .clearCookie("accessToken",options)
    .clearCookie("refreshToken",options)
    .json(new apiResponse(200,{},"user logged out successfully"))

})

const refreshAccessToken = asyncHandler(async(req,res)=>{
    try {
        const incomingRefreshToken=req.cookies.refreshToken || req.body.refreshToken
    
        if(!incomingRefreshToken) {
            throw new apiError(401,"unauth req")
        }
    
        const decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        );   
    
        const user =await User.findById(decodedToken._id)
    
        if(!user){
            throw apiError(401,"invalid token")
        }
    
        if(incomingRefreshToken!==user?.refreshToken){
            throw apiError(401,"ref token expired")
        }
    
        const options ={
            httpOnly:true,
            secure:true
        }
    
        const {accessToken,newRefreshToken}=await generateAccessAndRefreshTokens(user._id)
    
        return res
        .status(200)
        .cookie("accessToken",options)
        .cookie("newRefreshToken",options)
        return res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", newRefreshToken, options)
      .json(
        new ApiResponse(
          200,
          { accessToken, refreshToken: newRefreshToken },
          "Access token refreshed"
        )
      );
    } catch (error) {
        throw new apiError(401,error?.message || "invalid ref token")
    }
})



export { registerUser,
    loginUser,logoutUser,refreshAccessToken
 };

