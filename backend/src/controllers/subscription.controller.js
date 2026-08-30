import mongoose, {isValidObjectId} from "mongoose"
import {User} from "../models/user.model.js"
import { Subscription } from "../models/subscription.model.js"
import {apiError} from "../utils/apiError.js"
import {apiResponse} from "../utils/apiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"


const toggleSubscription = asyncHandler(async (req, res) => {

    const { channelId } = req.params;

    // 1. Check channelId
    if (!channelId) {
        throw new apiError(400, "Channel ID is required");
    }

    // 2. Validate channelId
    if (!isValidObjectId(channelId)) {
        throw new apiError(400, "Invalid channel ID");
    }

    // 3. Check if channel exists
    const channel = await User.findById(channelId);

    if (!channel) {
        throw new apiError(404, "Channel not found");
    }

    // 4. Prevent self-subscription
    if (channelId.toString() === req.user._id.toString()) {
        throw new apiError(400, "You cannot subscribe to yourself");
    }

    // 5. Check existing subscription
    const subscription = await Subscription.findOne({
        subscriber: req.user._id,
        channel: channelId
    });

    // 6. Toggle subscription
    if (subscription) {

        // Already subscribed → unsubscribe
        await Subscription.findByIdAndDelete(subscription._id);

        return res.status(200).json(
            new apiResponse(
                200,
                { subscribed: false },
                "Unsubscribed successfully"
            )
        );
    }

    // Not subscribed → subscribe
    await Subscription.create({
        subscriber: req.user._id,
        channel: channelId
    });

    return res.status(200).json(
        new apiResponse(
            200,
            { subscribed: true },
            "Subscribed successfully"
        )
    );
});
// controller to return subscriber list of a channel


const getUserChannelSubscribers = asyncHandler(async (req, res) => {

    const { channelId } = req.params;

    // 1. Check channelId
    if (!channelId) {
        throw new apiError(400, "Channel ID is required");
    }

    // 2. Validate channelId
    if (!isValidObjectId(channelId)) {
        throw new apiError(400, "Invalid channel ID");
    }

    // 3. Get subscribers
    const subscribers = await Subscription.aggregate([
        {
            $match: {
                channel: new mongoose.Types.ObjectId(channelId)
            }
        },

        {
            $lookup: {
                from: "users",
                localField: "subscriber",
                foreignField: "_id",
                as: "subscriber"
            }
        },

        {
            $unwind: "$subscriber"
        },

        {
            $project: {
                _id: 0,
                subscriber: {
                    _id: "$subscriber._id",
                    username: "$subscriber.username",
                    fullName: "$subscriber.fullName",
                    avatar: "$subscriber.avatar"
                }
            }
        }
    ]);

    return res.status(200).json(
        new apiResponse(
            200,
            subscribers,
            "Channel subscribers fetched successfully"
        )
    );
});

// controller to return channel list to which user has subscribed
const getSubscribedChannels = asyncHandler(async (req, res) => {

    const { subscriberId } = req.params;

    // 1. Check subscriberId
    if (!subscriberId) {
        throw new apiError(400, "Subscriber ID is required");
    }

    // 2. Validate subscriberId
    if (!isValidObjectId(subscriberId)) {
        throw new apiError(400, "Invalid subscriber ID");
    }

    // 3. Get subscribed channels
    const channels = await Subscription.aggregate([
        {
            $match: {
                subscriber: new mongoose.Types.ObjectId(subscriberId)
            }
        },

        {
            $lookup: {
                from: "users",
                localField: "channel",
                foreignField: "_id",
                as: "channel"
            }
        },

        {
            $unwind: "$channel"
        },

        {
            $project: {
                _id: 0,
                channel: {
                    _id: "$channel._id",
                    username: "$channel.username",
                    fullName: "$channel.fullName",
                    avatar: "$channel.avatar"
                }
            }
        }
    ]);

    return res.status(200).json(
        new apiResponse(
            200,
            channels,
            "Subscribed channels fetched successfully"
        )
    );
});

export {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels
}