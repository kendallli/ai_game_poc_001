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
var is_reconnecting := false
var last_state := WebSocketPeer.STATE_CLOSED

func _ready() -> void:
	ws_client = WebSocketPeer.new()
	connect_to_server()

func connect_to_server() -> void:
	if is_reconnecting:
		return  # Already attempting to reconnect

	var url := "ws://%s:%d" % [SERVER_HOST, SERVER_PORT]
	print("Connecting to server: ", url)
	var err = ws_client.connect_to_url(url)
	if err != OK:
		print("Failed to connect: ", err)
		# Retry after a delay
		is_reconnecting = true
		await get_tree().create_timer(2.0).timeout
		is_reconnecting = false
		connect_to_server()

func _process(_delta: float) -> void:
	ws_client.poll()
	var state = ws_client.get_ready_state()

	# Debug: Log state changes
	if state != last_state:
		print("WebSocket state changed: ", _state_to_string(last_state), " -> ", _state_to_string(state))
		last_state = state

	# Handle connection state changes
	if state == WebSocketPeer.STATE_OPEN:
		if not is_connected:
			is_connected = true
			print("Connected to server!")
			_on_connected()
	elif state == WebSocketPeer.STATE_CLOSED:
		if is_connected:
			is_connected = false
			var close_code = ws_client.get_close_code()
			var close_reason = ws_client.get_close_reason()
			print("Disconnected from server (code: ", close_code, ", reason: ", close_reason, ")")
			disconnected_from_server.emit()
			# Schedule reconnection
			if not is_reconnecting:
				_schedule_reconnect()

	# Process incoming messages (only when connected)
	if state == WebSocketPeer.STATE_OPEN:
		while ws_client.get_available_packet_count() > 0:
			var packet = ws_client.get_packet()
			var text = packet.get_string_from_utf8()
			_handle_message(text)

func _schedule_reconnect() -> void:
	is_reconnecting = true
	print("Scheduling reconnection in 2 seconds...")
	await get_tree().create_timer(2.0).timeout
	is_reconnecting = false
	print("Attempting to reconnect...")
	ws_client = WebSocketPeer.new()  # Create fresh WebSocket instance
	connect_to_server()

func _state_to_string(state: int) -> String:
	match state:
		WebSocketPeer.STATE_CONNECTING:
			return "CONNECTING"
		WebSocketPeer.STATE_OPEN:
			return "OPEN"
		WebSocketPeer.STATE_CLOSING:
			return "CLOSING"
		WebSocketPeer.STATE_CLOSED:
			return "CLOSED"
		_:
			return "UNKNOWN(" + str(state) + ")"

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
