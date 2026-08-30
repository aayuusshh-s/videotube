import mongoose, {isValidObjectId} from "mongoose"
import {Playlist} from "../models/playlist.model.js"
import {apiError} from "../utils/apiError.js"
import {apiResponse} from "../utils/apiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"


const createPlaylist = asyncHandler(async (req, res) => {

    const { name, description } = req.body;

    // 1. Validate name
    if (!name) {
        throw new apiError(400, "Playlist name is required");
    }

    // 2. Create playlist
    const playlist = await Playlist.create({
        name,
        description: description || "",
        owner: req.user._id,
        videos: []
    });

    // 3. Return response
    return res.status(201).json(
        new apiResponse(
            201,
            playlist,
            "Playlist created successfully"
        )
    );
});

const getUserPlaylists = asyncHandler(async (req, res) => {

    const { userId } = req.params;

    // 1. Check userId
    if (!userId) {
        throw new apiError(400, "User ID is required");
    }

    // 2. Validate userId
    if (!isValidObjectId(userId)) {
        throw new apiError(400, "Invalid user ID");
    }

    // 3. Find user's playlists
    const playlists = await Playlist.find({
        owner: userId
    }).sort({
        createdAt: -1
    });

    // 4. Return response
    return res.status(200).json(
        new apiResponse(
            200,
            playlists,
            "User playlists fetched successfully"
        )
    );
});

const getPlaylistById = asyncHandler(async (req, res) => {

    const { playlistId } = req.params;

    // 1. Check playlistId
    if (!playlistId) {
        throw new apiError(400, "Playlist ID is required");
    }

    // 2. Validate playlistId
    if (!isValidObjectId(playlistId)) {
        throw new apiError(400, "Invalid playlist ID");
    }

    // 3. Find playlist
    const playlist = await Playlist.findById(playlistId);

    // 4. Check if playlist exists
    if (!playlist) {
        throw new apiError(404, "Playlist not found");
    }

    // 5. Return response
    return res.status(200).json(
        new apiResponse(
            200,
            playlist,
            "Playlist fetched successfully"
        )
    );
});

const addVideoToPlaylist = asyncHandler(async (req, res) => {

    const { playlistId, videoId } = req.params;

    // 1. Check IDs
    if (!playlistId || !videoId) {
        throw new apiError(
            400,
            "Playlist ID and video ID are required"
        );
    }

    // 2. Validate IDs
    if (
        !isValidObjectId(playlistId) ||
        !isValidObjectId(videoId)
    ) {
        throw new apiError(
            400,
            "Invalid playlist ID or video ID"
        );
    }

    // 3. Find playlist
    const playlist = await Playlist.findById(playlistId);

    if (!playlist) {
        throw new apiError(404, "Playlist not found");
    }

    // 4. Check playlist owner
    if (
        playlist.owner.toString() !==
        req.user._id.toString()
    ) {
        throw new apiError(
            403,
            "You are not authorized to modify this playlist"
        );
    }

    // 5. Check video exists
    const video = await Video.findById(videoId);

    if (!video) {
        throw new apiError(404, "Video not found");
    }

    // 6. Check if video is already in playlist
    if (playlist.videos.includes(videoId)) {
        throw new apiError(
            400,
            "Video already exists in playlist"
        );
    }

    // 7. Add video
    playlist.videos.push(videoId);

    // 8. Save
    await playlist.save();

    return res.status(200).json(
        new apiResponse(
            200,
            playlist,
            "Video added to playlist successfully"
        )
    );
});

const removeVideoFromPlaylist = asyncHandler(async (req, res) => {

    const { playlistId, videoId } = req.params;

    // 1. Check IDs
    if (!playlistId || !videoId) {
        throw new apiError(
            400,
            "Playlist ID and video ID are required"
        );
    }

    // 2. Validate IDs
    if (
        !isValidObjectId(playlistId) ||
        !isValidObjectId(videoId)
    ) {
        throw new apiError(
            400,
            "Invalid playlist ID or video ID"
        );
    }

    // 3. Find playlist
    const playlist = await Playlist.findById(playlistId);

    if (!playlist) {
        throw new apiError(404, "Playlist not found");
    }

    // 4. Check ownership
    if (
        playlist.owner.toString() !==
        req.user._id.toString()
    ) {
        throw new apiError(
            403,
            "You are not authorized to modify this playlist"
        );
    }

    // 5. Check if video exists in playlist
    const videoExists = playlist.videos.some(
        (id) => id.toString() === videoId
    );

    if (!videoExists) {
        throw new apiError(
            404,
            "Video not found in playlist"
        );
    }

    // 6. Remove video
    playlist.videos = playlist.videos.filter(
        (id) => id.toString() !== videoId
    );

    // 7. Save playlist
    await playlist.save();

    return res.status(200).json(
        new apiResponse(
            200,
            playlist,
            "Video removed from playlist successfully"
        )
    );
});

const deletePlaylist = asyncHandler(async (req, res) => {

    const { playlistId } = req.params;

    // 1. Check playlistId
    if (!playlistId) {
        throw new apiError(400, "Playlist ID is required");
    }

    // 2. Validate playlistId
    if (!isValidObjectId(playlistId)) {
        throw new apiError(400, "Invalid playlist ID");
    }

    // 3. Find playlist
    const playlist = await Playlist.findById(playlistId);

    if (!playlist) {
        throw new apiError(404, "Playlist not found");
    }

    // 4. Check ownership
    if (
        playlist.owner.toString() !==
        req.user._id.toString()
    ) {
        throw new apiError(
            403,
            "You are not authorized to delete this playlist"
        );
    }

    // 5. Delete playlist
    await Playlist.findByIdAndDelete(playlistId);

    // 6. Send response
    return res.status(200).json(
        new apiResponse(
            200,
            {},
            "Playlist deleted successfully"
        )
    );
});

const updatePlaylist = asyncHandler(async (req, res) => {

    const { playlistId } = req.params;

    const { name, description } = req.body;

    // 1. Check playlistId
    if (!playlistId) {
        throw new apiError(400, "Playlist ID is required");
    }

    // 2. Validate playlistId
    if (!isValidObjectId(playlistId)) {
        throw new apiError(400, "Invalid playlist ID");
    }

    // 3. Find playlist
    const playlist = await Playlist.findById(playlistId);

    if (!playlist) {
        throw new apiError(404, "Playlist not found");
    }

    // 4. Check ownership
    if (
        playlist.owner.toString() !==
        req.user._id.toString()
    ) {
        throw new apiError(
            403,
            "You are not authorized to update this playlist"
        );
    }

    // 5. Update fields
    if (name) {
        playlist.name = name;
    }

    if (description !== undefined) {
        playlist.description = description;
    }

    // 6. Save
    await playlist.save();

    // 7. Return updated playlist
    return res.status(200).json(
        new apiResponse(
            200,
            playlist,
            "Playlist updated successfully"
        )
    );
});

export {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
}