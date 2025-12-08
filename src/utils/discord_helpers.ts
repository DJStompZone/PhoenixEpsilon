import { MessageCreateOptions, MessagePayload, TextBasedChannel } from "discord.js";

/**
 * Sends a message to a Discord channel with proper error handling
 * @param channelId The Discord channel to send the message to
 * @param content The content to send (string, MessagePayload, or MessageCreateOptions)
 * @param errorMessage The error message to log if the channel is not found
 */
export function sendToChannel(channelId: TextBasedChannel, content: string | MessagePayload | MessageCreateOptions, errorMessage: string): void {
    if (typeof channelId === "object") {
        (channelId as any).send(content).catch((error: any) => {
            console.error(`Error sending message: ${error.message}`);
        });
    } else {
        console.log(errorMessage);
    }
}
