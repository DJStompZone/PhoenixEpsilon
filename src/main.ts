import { loadConfig } from "./core/config/configLoader.js";
import { validateConfig } from "./utils/config_validator.js";
import { createDiscordClient, initializeDiscordClient, initializeChannels, setupDiscordEventHandlers } from "./utils/discord_client.js";
import { setupMinecraftClient, setupClientEventHandlers } from "./utils/minecraft_client.js";
import { setupDeathListener } from "./death_listener/deathMessage.js";
import { addPlayerListener } from "./player_device_listener/playerDeviceLogging.js";
import { setupSystemCommandsListener } from "./system_commands_listener/systemCommandsLogging.js";
import { setupVoiceChatListener } from "./handlers/onChat.js";
import { setupAntiCheatListener } from "./anticheat_listener/anticheat_logs.js";
import { loadWhitelist } from "./utils/whitelist_manager.js";
import { programName, programVersion } from "./utils/metadata.js";
import { Client as DiscordClient } from "discord.js";
import { Client as BedrockClient } from "bedrock-protocol";

export interface AppContext {
    config: ReturnType<typeof validateConfig>;
    whitelistData: ReturnType<typeof loadWhitelist>;
    discordClient: DiscordClient;
    channels: { mainChannel: any; anticheatChannel: any; systemCommandsChannel: any };
    bot: BedrockClient;
}

/**
 * Build and fully initialize the app, returning all core objects.
 *
 * This is what you import from a REPL or tests.
 *
 * @returns {Promise<AppContext>}
 */
export async function createApp(): Promise<AppContext> {
    console.log(`${programName} v${programVersion}`);

    // Load and validate configuration
    const loadedConfig = loadConfig();
    const config = validateConfig(loadedConfig);

    // Load whitelist data
    let whitelistData = loadWhitelist();

    // Setup Discord client
    const discordClient = createDiscordClient();
    await initializeDiscordClient(discordClient, config.token);

    // Initialize Discord channels
    const channels = await initializeChannels(discordClient, config);

    // Setup Minecraft client
    const bot = setupMinecraftClient(config, programName);

    // Setup client event handlers
    setupClientEventHandlers(bot, channels.mainChannel, channels.anticheatChannel, programName, config.username);

    // Setup Discord event handlers
    setupDiscordEventHandlers(discordClient, config, channels, bot, whitelistData);

    // Setup feature-specific listeners
    if (channels.mainChannel) {
        setupDeathListener(bot, channels.mainChannel);
        addPlayerListener(bot, channels.mainChannel, whitelistData);
    }

    if (channels.anticheatChannel && config.antiCheatEnabled) {
        setupAntiCheatListener(bot, channels.anticheatChannel);
    }

    if (channels.systemCommandsChannel && config.logSystemCommands) {
        setupSystemCommandsListener(bot, channels.systemCommandsChannel);
    }

    // Set up voice chat listener
    const guild = discordClient.guilds.cache.get(config.guild);
    if (guild) {
        setupVoiceChatListener(bot, guild);
    }

    return {
        config,
        whitelistData,
        discordClient,
        channels,
        bot,
    };
}

/**
 * CLI entry point.
 *
 * @returns {Promise<void>}
 */
export async function main() {
    try {
        await createApp();
    } catch (error) {
        console.error("Fatal error:", error);
        process.exitCode = 1;
    }
}

// Auto-run only when invoked directly
if (import.meta.url === `file://${process.argv[1]}`) {
    main();
}
