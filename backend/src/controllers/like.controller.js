import mongoose, {isValidObjectId} from "mongoose"
import {Like} from "../models/like.model.js"
import {apiError} from "../utils/apiError.js"
import {apiResponse} from "../utils/apiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const toggleVideoLike = asyncHandler(async (req, res) => {

    const { videoId } = req.params;

    // 1. Validate videoId
    if (!videoId) {
        throw new apiError(400, "Video ID is required");
    }

    if (!isValidObjectId(videoId)) {
        throw new apiError(400, "Invalid video ID");
    }

    // 2. Check if video exists
    const video = await Video.findById(videoId);

    if (!video) {
        throw new apiError(404, "Video not found");
    }

    // 3. Check existing like
    const like = await Like.findOne({
        video: videoId,
        likedBy: req.user._id
    });

    // 4. Toggle
    if (like) {

        await Like.findByIdAndDelete(like._id);

        return res.status(200).json(
            new apiResponse(
                200,
                { liked: false },
                "Video unliked successfully"
            )
        );
    }

    await Like.create({
        video: videoId,
        likedBy: req.user._id
    });

    return res.status(200).json(
        new apiResponse(
            200,
            { liked: true },
            "Video liked successfully"
        )
    );
});

const toggleCommentLike = asyncHandler(async (req, res) => {

    const { commentId } = req.params;

    // 1. Validate commentId
    if (!commentId) {
        throw new apiError(400, "Comment ID is required");
    }

    if (!isValidObjectId(commentId)) {
        throw new apiError(400, "Invalid comment ID");
    }

    // 2. Check if comment exists
    const comment = await Comment.findById(commentId);

    if (!comment) {
        throw new apiError(404, "Comment not found");
    }

    // 3. Check existing like
    const like = await Like.findOne({
        comment: commentId,
        likedBy: req.user._id
    });

    // 4. Toggle
    if (like) {

        await Like.findByIdAndDelete(like._id);

        return res.status(200).json(
            new apiResponse(
                200,
                { liked: false },
                "Comment unliked successfully"
            )
        );
    }

    await Like.create({
        comment: commentId,
        likedBy: req.user._id
    });

    return res.status(200).json(
        new apiResponse(
            200,
            { liked: true },
            "Comment liked successfully"
        )
    );
});

const toggleTweetLike = asyncHandler(async (req, res) => {

    const { tweetId } = req.params;

    // 1. Validate tweetId
    if (!tweetId) {
        throw new apiError(400, "Tweet ID is required");
    }

    if (!isValidObjectId(tweetId)) {
        throw new apiError(400, "Invalid tweet ID");
    }

    // 2. Check if tweet exists
    const tweet = await Tweet.findById(tweetId);

    if (!tweet) {
        throw new apiError(404, "Tweet not found");
    }

    // 3. Check existing like
    const like = await Like.findOne({
        tweet: tweetId,
        likedBy: req.user._id
    });

    // 4. Toggle
    if (like) {

        await Like.findByIdAndDelete(like._id);

        return res.status(200).json(
            new apiResponse(
                200,
                { liked: false },
                "Tweet unliked successfully"
            )
        );
    }

    await Like.create({
        tweet: tweetId,
        likedBy: req.user._id
    });

    return res.status(200).json(
        new apiResponse(
            200,
            { liked: true },
            "Tweet liked successfully"
        )
    );
});

const getLikedVideos = asyncHandler(async (req, res) => {

    const likedVideos = await Like.aggregate([
        {
            $match: {
                likedBy: new mongoose.Types.ObjectId(req.user._id),
                video: { $exists: true }
            }
        },

        {
            $lookup: {
                from: "videos",
                localField: "video",
                foreignField: "_id",
                as: "video"
            }
        },

        {
            $unwind: "$video"
        },

        {
            $replaceRoot: {
                newRoot: "$video"
            }
        }
    ]);

    return res.status(200).json(
        new apiResponse(
            200,
            likedVideos,
            "Liked videos fetched successfully"
        )
    );
});

export {
    toggleCommentLike,
    toggleTweetLike,
    toggleVideoLike,
    getLikedVideos
}