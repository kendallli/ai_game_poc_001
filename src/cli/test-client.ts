import WebSocket from 'ws';

function createTestClient() {
  console.log('=== Test WebSocket Client ===\n');

  const ws = new WebSocket('ws://localhost:9001');

  ws.on('open', () => {
    console.log('Connected to server!');

    // Send JoinGame message
    const joinMessage = {
      type: 'join_game',
      payload: { playerName: 'TestPlayer' },
    };
    console.log('Sending join_game message...');
    ws.send(JSON.stringify(joinMessage));

    // Send a chat message after joining
    setTimeout(() => {
      const chatMessage = {
        type: 'chat',
        payload: { message: 'Hello from test client!' },
      };
      console.log('Sending chat message...');
      ws.send(JSON.stringify(chatMessage));
    }, 1000);

    // Send player input
    setTimeout(() => {
      const inputMessage = {
        type: 'player_input',
        payload: {
          inputId: 'input_1',
          movement: { x: 1, y: 0 },
          actions: [],
        },
      };
      console.log('Sending player input...');
      ws.send(JSON.stringify(inputMessage));
    }, 2000);
  });

  ws.on('message', (data: Buffer) => {
    const message = JSON.parse(data.toString());
    console.log(`\nReceived message (${message.type}):`);

    switch (message.type) {
      case 'welcome':
        console.log(`  Player ID: ${message.payload.playerId}`);
        break;
      case 'world_snapshot':
        console.log(`  Tick: ${message.payload.tick}`);
        console.log(`  Units: ${message.payload.state.units.length}`);
        console.log(`  Town Health: ${message.payload.state.town.health}`);
        break;
      case 'world_diff':
        console.log(`  Updated units: ${message.payload.changes.updatedUnits.length}`);
        console.log(`  Removed units: ${message.payload.changes.removedUnitIds.length}`);
        break;
      case 'chat_broadcast':
        console.log(`  From: ${message.payload.from}`);
        console.log(`  Message: ${message.payload.message}`);
        break;
      case 'error':
        console.log(`  Error code: ${message.payload.code}`);
        console.log(`  Error message: ${message.payload.message}`);
        break;
      default:
        console.log(JSON.stringify(message.payload, null, 2));
    }
  });

  ws.on('error', (error: Error) => {
    console.error('WebSocket error:', error.message);
  });

  ws.on('close', () => {
    console.log('\nDisconnected from server');
  });

  // Close after 10 seconds
  setTimeout(() => {
    console.log('\nClosing connection...');
    ws.close();
    setTimeout(() => process.exit(0), 1000);
  }, 10000);
}

createTestClient();
