extends Node
class_name NetworkClient

# Message type constants - Client to Server
const MSG_JOIN_GAME := "join_game"
const MSG_PLAYER_INPUT := "player_input"
const MSG_CHAT := "chat"
const MSG_CHAT_TO_CHAMPION := "chat_to_champion"

# Message type constants - Server to Client
const MSG_WELCOME := "welcome"
const MSG_WORLD_SNAPSHOT := "world_snapshot"
const MSG_WORLD_DIFF := "world_diff"
const MSG_CHAT_BROADCAST := "chat_broadcast"
const MSG_CHAT_FROM_CHAMPION := "chat_from_champion"
const MSG_ERROR := "error"

# Configuration
const SERVER_HOST := "127.0.0.1"
const SERVER_PORT := 9001
var AUTO_JOIN_NAME := "Player_" + str(randi() % 1000)

# Signals
signal connected_to_server()
signal disconnected_from_server()
signal message_received(msg_type: String, payload: Dictionary)

# WebSocket client
var ws_client: WebSocketPeer
var player_id: String = ""
var is_connected := false

func _ready() -> void:
	ws_client = WebSocketPeer.new()
	connect_to_server()

func connect_to_server() -> void:
	var url := "ws://%s:%d" % [SERVER_HOST, SERVER_PORT]
	print("Connecting to server: ", url)
	var err = ws_client.connect_to_url(url)
	if err != OK:
		print("Failed to connect: ", err)
		# Retry after a delay
		await get_tree().create_timer(2.0).timeout
		connect_to_server()

func _process(_delta: float) -> void:
	ws_client.poll()
	var state = ws_client.get_ready_state()

	# Handle connection state changes
	if state == WebSocketPeer.STATE_OPEN and not is_connected:
		is_connected = true
		print("Connected to server!")
		_on_connected()
	elif state == WebSocketPeer.STATE_CLOSED and is_connected:
		is_connected = false
		print("Disconnected from server")
		disconnected_from_server.emit()
		# Auto-reconnect after delay
		await get_tree().create_timer(2.0).timeout
		connect_to_server()

	# Process incoming messages
	while ws_client.get_available_packet_count() > 0:
		var packet = ws_client.get_packet()
		var text = packet.get_string_from_utf8()
		_handle_message(text)

func _on_connected() -> void:
	connected_to_server.emit()
	# Automatically send join_game
	send_message(MSG_JOIN_GAME, {"playerName": AUTO_JOIN_NAME})

func _handle_message(text: String) -> void:
	var json = JSON.new()
	var parse_result = json.parse(text)

	if parse_result != OK:
		print("Failed to parse message: ", text)
		return

	var data = json.data
	if not data is Dictionary:
		print("Invalid message format: ", text)
		return

	var msg_type: String = data.get("type", "")
	var payload: Dictionary = data.get("payload", {})

	# Handle special messages internally
	if msg_type == MSG_WELCOME:
		player_id = payload.get("playerId", "")
		print("Received welcome! Player ID: ", player_id)
	elif msg_type == MSG_ERROR:
		print("Server error: ", payload.get("message", "Unknown error"))

	# Emit signal for game logic to handle
	message_received.emit(msg_type, payload)

func send_message(msg_type: String, payload: Dictionary) -> void:
	if not is_connected:
		print("Cannot send message - not connected")
		return

	var obj := {
		"type": msg_type,
		"payload": payload
	}
	var text := JSON.stringify(obj)
	var err = ws_client.send_text(text)
	if err != OK:
		print("Failed to send message: ", err)

func send_player_input(movement: Vector2, actions: Array = []) -> void:
	var input_id := str(Time.get_ticks_msec()) + "_" + str(randi())
	send_message(MSG_PLAYER_INPUT, {
		"inputId": input_id,
		"movement": {"x": movement.x, "y": movement.y},
		"actions": actions
	})

func send_chat(message: String) -> void:
	send_message(MSG_CHAT, {"message": message})

func send_chat_to_champion(champion_unit_id: String, message: String) -> void:
	send_message(MSG_CHAT_TO_CHAMPION, {
		"championUnitId": champion_unit_id,
		"message": message
	})

func get_player_id() -> String:
	return player_id
