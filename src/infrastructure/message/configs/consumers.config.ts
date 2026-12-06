export const messageConsumersConfig: Record<string, string> = {
    battleTerminated: process.env.MESSAGE_CONSUMER_TOPIC_BATTLE_TERMINATED ?? 'engine.battle_terminated',
};

export default messageConsumersConfig;
