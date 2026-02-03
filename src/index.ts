import 'dotenv/config';
import 'reflect-metadata';
import { DaemoBuilder, DaemoHostedConnection } from 'daemo-engine';
import { BattleFunctions } from './services/BattleFunctions';

async function main() {
    console.log('🎮 Starting Battle Agent...');

    const apiKey = process.env.DAEMO_AGENT_API_KEY;
    if (!apiKey) {
        throw new Error('DAEMO_AGENT_API_KEY is missing!');
    }

    console.log('API Key:', apiKey.slice(0, 20) + '...');

    const battleService = new BattleFunctions();

    const sessionData = new DaemoBuilder()
        .withServiceName('battle_service')
        .registerService(battleService)
        .build();

    console.log('🔌 Connecting to gateway...');

    const connection = new DaemoHostedConnection(
        {
            daemoGatewayUrl: process.env.DAEMO_GATEWAY_URL || 'grpc.daemo.com:443',
            agentApiKey: apiKey,
        },
        sessionData
    );

    await connection.start();
    console.log('🚀 Connected!');
}

main().catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
});