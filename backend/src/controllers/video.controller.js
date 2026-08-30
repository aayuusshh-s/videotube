import mongoose, {isValidObjectId} from "mongoose"
import {Video} from "../models/video.model.js"
import {User} from "../models/user.model.js"
import {apiError} from "../utils/apiError.js"
import {apiResponse} from "../utils/apiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"


const getAllVideos = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, query, sortBy, sortType, userId } = req.query
    //TODO: get all videos based on query, sort, pagination
    const skip = (Number(page) - 1) * Number(limit);

    const videos =Video.aggregate([{
        $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner"
            }
        }, 
        {
            $unwind: "$owner"
        },
        {
            $project: {
                title: 1,
                description: 1,
                videoFile: 1,
                thumbnail: 1,
                duration: 1,
                views: 1,
                createdAt: 1,

                owner: {
                    _id: "$owner._id",
                    username: "$owner.username",
                    fullName: "$owner.fullName",
                    avatar: "$owner.avatar"
                }
            }
        }, {
            $sort: {
                createdAt: -1
            }
        },

        {
            $skip: skip
        },

        {
            $limit: Number(limit)
        }

])

})

const publishAVideo = asyncHandler(async (req, res) => {
    const { title, description} = req.body
    // TODO: get video, upload to cloudinary, create video

    if (!title || !description) {
        throw new apiError(400, "Title and description are required");
    }

    const videoFile = req.files?.videoFile?.[0];
    const thumbnail = req.files?.thumbnail?.[0];
if (!videoFile) {
        throw new apiError(400, "Video file is required");
    }

    if (!thumbnail) {
        throw new apiError(400, "Thumbnail is required");
    }
     const videoUpload = await uploadOnCloudinary(videoFile.path);

    if (!videoUpload) {
        throw new apiError(500, "Video upload failed");
    }

    // Upload thumbnail to Cloudinary
    const thumbnailUpload = await uploadOnCloudinary(thumbnail.path);

    if (!thumbnailUpload) {
        throw new apiError(500, "Thumbnail upload failed");
    }
    const video = await Video.create({
        videoFile: videoUpload.url,
        thumbnail: thumbnailUpload.url,
        title,
        description,
        owner: req.user._id,
        duration: videoUpload.duration || 0,
        isPublished: true
    })
    return res
        .status(201)
        .json(
            new apiResponse(
                201,
                video,
                "Video published successfully"
            )
        )
})

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: get video by id
    if (!isValidObjectId(videoId)) {
        throw new apiError(400, "Invalid video ID");
    }

    const video = await Video.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(videoId)
            }
        },

        {
            $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner"
            }
        },

        {
            $unwind: "$owner"
        },

        {
            $project: {
                title: 1,
                description: 1,
                videoFile: 1,
                thumbnail: 1,
                duration: 1,
                views: 1,
                createdAt: 1,
                isPublished: 1,

                owner: {
                    _id: "$owner._id",
                    username: "$owner.username",
                    fullName: "$owner.fullName",
                    avatar: "$owner.avatar"
                }
            }
        }
    ]);


    if (!video.length) {
        throw new apiError(404, "Video not found");
    }

    return res
        .status(200)
        .json(
            new apiResponse(
                200,
                video[0],
                "Video fetched successfully"
            )
        );


})

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: update video details like title, description, thumbnail
    const { title, description } = req.body;

    if(!isValidObjectId(videoId)){
        throw new apiError(400,"not valid obj id")
    }
    // Find video
    const video = await Video.findById(videoId);

    if (!video) {
        throw new apiError(404, "Video not found");
    }

    // Check ownership
    if (video.owner.toString() !== req.user._id.toString()) {
        throw new apiError(
            403,
            "You are not authorized to update this video"
        );
    }
      if (title) {
        video.title = title;
    }

    if (description) {
        video.description = description;
    }

    await video.save();

    return res
        .status(200)
        .json(
            new apiResponse(
                200,
                video,
                "Video updated successfully"
            )
        );


})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: delete video
    if(!isValidObjectId(videoId)){
        throw new apiError(400,"not valid obj id")
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new apiError(404, "Video not found");
    }

    // 4. Check ownership
    if (video.owner.toString() !== req.user._id.toString()) {
        throw new apiError(
            403,
            "You are not authorized to delete this video"
        );
    }

    await Video.findByIdAndDelete(videoId);
    
    return res
        .status(200)
        .json(
            new apiResponse(
                200,
                {},
                "Video deleted successfully"
            )
        );
})

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    if (!isValidObjectId(videoId)) {
        throw new apiError(400, "Invalid video ID");
    }

    // 3. Find video
    const video = await Video.findById(videoId);

    if (!video) {
        throw new apiError(404, "Video not found");
    }

    // 4. Check ownership
    if (video.owner.toString() !== req.user._id.toString()) {
        throw new apiError(
            403,
            "You are not authorized to change this video"
        );
    }

    // 5. Toggle publish status
    video.isPublished = !video.isPublished;

    // 6. Save
    await video.save();

    return res
        .status(200)
        .json(
            new apiResponse(
                200,
                video,
                `Video ${
                    video.isPublished ? "published" : "unpublished"
                } successfully`
            )
        );
})

export {
    getAllVideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
}