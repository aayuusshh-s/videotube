import mongoose from "mongoose"
import {Comment} from "../models/comment.model.js"
import {apiError} from "../utils/apiError.js"
import {apiResponse} from "../utils/apiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const getVideoComments = asyncHandler(async (req, res) => {

    const { videoId } = req.params;

    const { page = 1, limit = 10 } = req.query;

    // 1. Validate videoId
    if (!videoId) {
        throw new apiError(400, "Video ID is required");
    }

    if (!isValidObjectId(videoId)) {
        throw new apiError(400, "Invalid video ID");
    }

    // 2. Check video exists
    const video = await Video.findById(videoId);

    if (!video) {
        throw new apiError(404, "Video not found");
    }

    // 3. Pagination
    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    const skip = (pageNumber - 1) * limitNumber;

    // 4. Get comments
    const comments = await Comment.find({
        video: videoId
    })
        .populate("owner", "username fullName avatar")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber);

    // 5. Total comments
    const totalComments = await Comment.countDocuments({
        video: videoId
    });

    return res.status(200).json(
        new apiResponse(
            200,
            {
                comments,
                totalComments,
                page: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(totalComments / limitNumber)
            },
            "Video comments fetched successfully"
        )
    );
});


const addComment = asyncHandler(async (req, res) => {

    const { videoId } = req.params;
    const { content } = req.body;

    // 1. Validate videoId
    if (!videoId) {
        throw new apiError(400, "Video ID is required");
    }

    if (!isValidObjectId(videoId)) {
        throw new apiError(400, "Invalid video ID");
    }

    // 2. Validate content
    if (!content || !content.trim()) {
        throw new apiError(400, "Comment content is required");
    }

    // 3. Check video exists
    const video = await Video.findById(videoId);

    if (!video) {
        throw new apiError(404, "Video not found");
    }

    // 4. Create comment
    const comment = await Comment.create({
        content: content.trim(),
        video: videoId,
        owner: req.user._id
    });

    // 5. Get populated comment
    const createdComment = await Comment.findById(comment._id)
        .populate("owner", "username fullName avatar");

    return res.status(201).json(
        new apiResponse(
            201,
            createdComment,
            "Comment added successfully"
        )
    );
});


const updateComment = asyncHandler(async (req, res) => {

    const { commentId } = req.params;
    const { content } = req.body;

    // 1. Validate commentId
    if (!commentId) {
        throw new apiError(400, "Comment ID is required");
    }

    if (!isValidObjectId(commentId)) {
        throw new apiError(400, "Invalid comment ID");
    }

    // 2. Validate content
    if (!content || !content.trim()) {
        throw new apiError(400, "Comment content is required");
    }

    // 3. Find comment
    const comment = await Comment.findById(commentId);

    if (!comment) {
        throw new apiError(404, "Comment not found");
    }

    // 4. Check ownership
    if (
        comment.owner.toString() !==
        req.user._id.toString()
    ) {
        throw new apiError(
            403,
            "You are not authorized to update this comment"
        );
    }

    // 5. Update
    comment.content = content.trim();

    await comment.save();

    // 6. Populate owner
    const updatedComment = await Comment.findById(comment._id)
        .populate("owner", "username fullName avatar");

    return res.status(200).json(
        new apiResponse(
            200,
            updatedComment,
            "Comment updated successfully"
        )
    );
});


const deleteComment = asyncHandler(async (req, res) => {

    const { commentId } = req.params;

    // 1. Validate commentId
    if (!commentId) {
        throw new apiError(400, "Comment ID is required");
    }

    if (!isValidObjectId(commentId)) {
        throw new apiError(400, "Invalid comment ID");
    }

    // 2. Find comment
    const comment = await Comment.findById(commentId);

    if (!comment) {
        throw new apiError(404, "Comment not found");
    }

    // 3. Check ownership
    if (
        comment.owner.toString() !==
        req.user._id.toString()
    ) {
        throw new apiError(
            403,
            "You are not authorized to delete this comment"
        );
    }

    // 4. Delete comment
    await Comment.findByIdAndDelete(commentId);

    return res.status(200).json(
        new apiResponse(
            200,
            {},
            "Comment deleted successfully"
        )
    );
});
export {
    getVideoComments, 
    addComment, 
    updateComment,
     deleteComment
    }