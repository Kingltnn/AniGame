let autoBattleEnabled = false;
let opponentCardInfo = null; // Stores { name: "Card Name", rarity: "UR" }

// Counter for opponent card rarities
let opponentRarityCounter = {
    "C": 0,
    "UC": 0,
    "R": 0,
    "SR": 0,
    "UR": 0
};

let getRarityRef; // Reference to getRarity from main.js
let BOT_ID_Ref;   // Reference to BOT_ID from main.js
let CHANNEL_ID_Ref; // Reference to CHANNEL_ID from main.js

function initialize(getRarityFunc, botId, channelId) {
    getRarityRef = getRarityFunc;
    BOT_ID_Ref = botId;
    CHANNEL_ID_Ref = channelId;
}

function extractOpponentCardInfo(message) {
    if (!message.embeds || message.embeds.length === 0) return null;

    const embed = message.embeds[0];
    const contentToParse = embed.description || "";
    const embedTitle = embed.title || "";

    if (embedTitle.includes("Challenging Floor")) {
        const cardBlocks = contentToParse.split('\n\n'); // Split by double newline to get card blocks
        
        if (cardBlocks.length >= 2) {
            const opponentCardBlock = cardBlocks[1].trim(); // The second block is the opponent's card
            
            const emojiMatches = [...opponentCardBlock.matchAll(/<:(.*?):.*?>/g)];
            const rarityString = emojiMatches.map(match => match[1]).join(" ");

            const nameMatch = opponentCardBlock.match(/\*\*(.*?)\*\*/);

            if (rarityString && nameMatch) {
                const name = nameMatch[1];
                const rarity = getRarityRef(rarityString);

                if (rarity) {
                    return { name, rarity };
                }
            }
        }
    } else if (contentToParse.includes("FLOOR GUARDIAN")) { // Keep old logic for other cases if needed
        const lines = contentToParse.split('\n');
        const guardianIndex = lines.findIndex(line => line.includes("FLOOR GUARDIAN"));

        if (guardianIndex !== -1 && lines.length > guardianIndex + 1) {
            const cardInfoLine = lines[guardianIndex + 1].trim();
            
            const emojiMatches = [...cardInfoLine.matchAll(/<:(.*?):.*?>/g)];
            const rarityString = emojiMatches.map(match => match[1]).join(" ");

            const nameMatch = cardInfoLine.match(/\*\*(.*?)\*\*/);

            if (rarityString && nameMatch) {
                const name = nameMatch[1];
                const rarity = getRarityRef(rarityString);

                if (rarity) {
                    return { name, rarity };
                }
            }
        }
    }
    return null;
}

function handleVictory(msg) {
    let victoryDetected = false;

    if (msg.content && msg.content.includes("Victory")) {
        victoryDetected = true;
    }
    else if (msg.embeds && msg.embeds.length > 0) {
        const embed = msg.embeds[0];
        const description = embed.description || "";
        const title = embed.title || "";

        if (title.includes("Victory")) {
            victoryDetected = true;
        } else if (description.includes("Victory")) {
            victoryDetected = true;
        }
    }

    if (victoryDetected) {
        if (opponentCardInfo) {
            if (opponentRarityCounter[opponentCardInfo.rarity] !== undefined) {
                opponentRarityCounter[opponentCardInfo.rarity]++;
            }
            opponentCardInfo = null; // Reset for the next battle
        }
    }
}


async function handleAutoBattle(msg) {
    if (!autoBattleEnabled) return;

    if (!opponentCardInfo) {
        const cardInfo = extractOpponentCardInfo(msg);
        if (cardInfo) {
            opponentCardInfo = cardInfo;
        }
    }
    
    if (msg.components.length > 0 && msg.components[0].components.length > 0) {
        let buttonToClick = null;
        const components = msg.components[0].components;

        const confirmButton = components.find(b => b.emoji && b.emoji.name === '✅');
        const battleButton = components.find(b => b.label === 'Battle');
        const clearedButton = components.find(b => b.label === 'LOCATION CLEARED');
        const battleNewLocationButton = components.find(b => b.label === 'Battle New Location');

        if (confirmButton) {
            buttonToClick = confirmButton;
        } else if (battleButton) {
            buttonToClick = battleButton;
        } else if (clearedButton) {
            buttonToClick = clearedButton;
        } else if (battleNewLocationButton) {
            buttonToClick = battleNewLocationButton;
        }
        
        if (buttonToClick) {
             setTimeout(() => {
                msg.clickButton(buttonToClick.customId).catch(() => {
                    // console.log(`Failed to click button: ${buttonToClick.label || buttonToClick.emoji.name}`); // Debug removed
                });
            }, 1000); // 1-second delay
        }
    }
}

function toggleAutoBattle(msg) {
    autoBattleEnabled = !autoBattleEnabled;
    msg.channel.send(`> Auto battle is **${autoBattleEnabled ? "Enabled" : "Disabled"}**!`);
    if (!autoBattleEnabled) {
        opponentCardInfo = null; // Reset opponent info when disabling auto-battle
         for (let rarity in opponentRarityCounter) {
                opponentRarityCounter[rarity] = 0;
            }
    }
}

function stopAutoBattle(msg) {
    if (autoBattleEnabled) {
        autoBattleEnabled = false;
        opponentCardInfo = null; // Reset opponent info when disabling auto-battle
        for (let rarity in opponentRarityCounter) {
            opponentRarityCounter[rarity] = 0;
        }
        msg.channel.send(`> Auto battle đã dừng.`);
    } else {
        msg.channel.send(`> Auto battle hiện không hoạt động.`);
    }
}

function getBattleSummary(msg) {
    let out = "";
    let totalBattles = 0;
    for (let rarity in opponentRarityCounter) {
        if (opponentRarityCounter[rarity] > 0) {
            out += `> - **${rarity}:** \`${opponentRarityCounter[rarity]}\`\n`;
            totalBattles += opponentRarityCounter[rarity];
        }
    }
    if (out === "") {
        msg.channel.send("> Chưa có trận chiến nào được ghi lại.");
    } else {
        msg.channel.send(`> ## Thống kê thẻ đối thủ trong trận chiến\n> ### Tổng số trận đã ghi lại: \`${totalBattles}\`\n` + out);
    }
}

module.exports = {
    initialize,
    handleAutoBattle,
    handleVictory,
    toggleAutoBattle,
    stopAutoBattle, // Export the new function
    getBattleSummary
};