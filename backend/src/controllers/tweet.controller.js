import mongoose, { isValidObjectId } from "mongoose"
import {Tweet} from "../models/tweet.model.js"
import {User} from "../models/user.model.js"
import {apiError} from "../utils/apiError.js"
import {apiResponse} from "../utils/apiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const createTweet = asyncHandler(async (req, res) => {
    //TODO: create tweet
    const {content}= req.body
    if(!content || content.trim()==="") {
        throw new apiError(400,"content is req")
    }
    const tweet = await Tweet.create({
        content :content,
    owner: req.user._id    
})
   return res
    .status(201)
    .json(
        new apiResponse(
            201,
            tweet,
            "Tweet created successfully"
        )
    );

})

const getUserTweets = asyncHandler(async (req, res) => {
    const { owner } = req.params;
    // if (!owner) {
    //     throw new ApiError(400, "Owner is required");
    // }

     if (!mongoose.isValidObjectId(owner)) {
        throw new apiError(400, "Invalid owner ID");
    } //to know whether the owner is obj of mongodb or not

    const tweets = await Tweet.find({
        owner: owner
    }).sort({ createdAt: -1 });

    return res
        .status(200)
        .json(
            new apiResponse(
                200,
                tweets,
                "Tweets fetched successfully"
            )
        );
});

const updateTweet = asyncHandler(async (req, res) => {
    //TODO: update tweet
    const {tweetId} = req.params
    const {content}= req.body
    if(!content || content.trim()==""){
        throw new apiError(400,"content is req")
    }
    const tweet = await Tweet.findById(tweetId)
    if (!tweet) {
        throw new apiError(404, "Tweet not found");
    }
    if (tweet.owner.toString() !== req.user._id.toString()) {
        throw new apiError(403, "You are not allowed to update this tweet");
    }//owner and user are found by the jwt middleware

    tweet.content=content
    await tweet.save()

    return res
        .status(200)
        .json(new apiResponse(200,tweet,"successfully update"))


})

const deleteTweet = asyncHandler(async (req, res) => {
    //TODO: delete tweet
    const {tweetId} = req.params
    const tweet = await Tweet.findById(tweetId)

    if (!tweet) {
        throw new apiError(404, "Tweet not found");
    }
    if(tweet.owner.toString()!==req.user._id.toString()){
        throw new apiError(403,"owner doesn't match")
    }

    await Tweet.findByIdAndDelete(tweetId);

    return res  
        .status(200)
        .json(200, new apiResponse(200,{},"successfully deleted"))
    
})

export {
    createTweet,
    getUserTweets,
    updateTweet,
    deleteTweet
}