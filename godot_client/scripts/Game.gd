extends Node2D
class_name Game

# Configuration
const POSITION_SCALE := 1.0  # Adjust if server coordinates need scaling
const INPUT_SEND_RATE := 0.05  # Send input every 50ms

# References (assigned in editor or _ready)
@onready var network_client: NetworkClient = $NetworkClient
@onready var camera: Camera2D = $Camera2D
@onready var unit_layer: Node2D = $WorldRoot/UnitLayer
@onready var structure_layer: Node2D = $WorldRoot/StructureLayer
@onready var ui_hud: UiHud = $UI/UiHud
@onready var chat_panel: ChatPanel = $UI/ChatPanel

# Preload scenes
var unit_view_scene = preload("res://scenes/UnitView.tscn")
var structure_view_scene = preload("res://scenes/StructureView.tscn")

# World state cache
var world_state := {
	"tick": 0,
	"units": {},
	"structures": {},
	"time": {},
	"town": {},
	"resources": {}
}

# Unit and structure node tracking
var unit_nodes := {}  # unit_id -> UnitView
var structure_nodes := {}  # structure_id -> StructureView

# Input tracking
var current_movement := Vector2.ZERO
var last_movement := Vector2.ZERO
var input_timer := 0.0

func _ready() -> void:
	# Connect network signals
	network_client.connected_to_server.connect(_on_connected)
	network_client.disconnected_from_server.connect(_on_disconnected)
	network_client.message_received.connect(_on_message_received)

	# Connect chat signals
	chat_panel.chat_sent.connect(_on_chat_sent)

	# Setup camera
	camera.enabled = true

func _process(delta: float) -> void:
	_handle_input(delta)

func _handle_input(delta: float) -> void:
	# Read WASD / Arrow keys
	var input_vec := Vector2.ZERO

	if Input.is_action_pressed("ui_up") or Input.is_key_pressed(KEY_W):
		input_vec.y -= 1
	if Input.is_action_pressed("ui_down") or Input.is_key_pressed(KEY_S):
		input_vec.y += 1
	if Input.is_action_pressed("ui_left") or Input.is_key_pressed(KEY_A):
		input_vec.x -= 1
	if Input.is_action_pressed("ui_right") or Input.is_key_pressed(KEY_D):
		input_vec.x += 1

	# Normalize
	if input_vec.length() > 0:
		input_vec = input_vec.normalized()

	current_movement = input_vec

	# Send input at fixed rate if changed
	input_timer += delta
	if input_timer >= INPUT_SEND_RATE:
		if current_movement != last_movement:
			if current_movement.length() > 0:
				network_client.send_player_input(current_movement)
			else:
				# Send zero movement to stop
				network_client.send_player_input(Vector2.ZERO)
			last_movement = current_movement
		input_timer = 0.0

# Network event handlers
func _on_connected() -> void:
	print("Game: Connected to server")
	chat_panel.add_system_message("Connected to server!")

func _on_disconnected() -> void:
	print("Game: Disconnected from server")
	chat_panel.add_system_message("Disconnected from server. Reconnecting...")

func _on_message_received(msg_type: String, payload: Dictionary) -> void:
	match msg_type:
		NetworkClient.MSG_WELCOME:
			_handle_welcome(payload)
		NetworkClient.MSG_WORLD_SNAPSHOT:
			_handle_world_snapshot(payload)
		NetworkClient.MSG_WORLD_DIFF:
			_handle_world_diff(payload)
		NetworkClient.MSG_CHAT_BROADCAST:
			_handle_chat_broadcast(payload)
		NetworkClient.MSG_CHAT_FROM_CHAMPION:
			_handle_chat_from_champion(payload)
		NetworkClient.MSG_ERROR:
			_handle_error(payload)

func _handle_welcome(payload: Dictionary) -> void:
	var player_id = payload.get("playerId", "")
	chat_panel.add_system_message("Welcome! Your ID: " + player_id)

func _handle_world_snapshot(payload: Dictionary) -> void:
	# Replace entire world state
	world_state = payload

	# Rebuild entire scene
	_rebuild_world()

	# Update UI
	ui_hud.update_top_bar(world_state)

func _handle_world_diff(payload: Dictionary) -> void:
	# For Phase 7, treat diffs as snapshots (simplified)
	# In a full implementation, apply incremental updates
	if payload.has("full_state"):
		_handle_world_snapshot(payload.full_state)
	else:
		# Apply diff logic (for now, just update what's present)
		if payload.has("units"):
			for unit_id in payload.units:
				var unit_data = payload.units[unit_id]
				world_state.units[unit_id] = unit_data
				_update_or_create_unit(unit_id, unit_data)

		if payload.has("structures"):
			for structure_id in payload.structures:
				var structure_data = payload.structures[structure_id]
				world_state.structures[structure_id] = structure_data
				_update_or_create_structure(structure_id, structure_data)

		# Update UI
		ui_hud.update_top_bar(world_state)

func _handle_chat_broadcast(payload: Dictionary) -> void:
	var player_name = payload.get("playerName", "Unknown")
	var message = payload.get("message", "")
	chat_panel.add_chat_message(player_name, message)

func _handle_chat_from_champion(payload: Dictionary) -> void:
	var champion_name = payload.get("championName", "Champion")
	var message = payload.get("message", "")
	chat_panel.add_champion_message(champion_name, message)

	# Auto-set this champion as target for replies
	var champion_id = payload.get("championUnitId", "")
	if champion_id:
		chat_panel.set_champion_target(champion_id, champion_name)

func _handle_error(payload: Dictionary) -> void:
	var error_msg = payload.get("message", "Unknown error")
	chat_panel.add_system_message("Error: " + error_msg)

# World building
func _rebuild_world() -> void:
	# Clear existing nodes
	_clear_world()

	# Create units
	var units = world_state.get("units", {})
	for unit_id in units:
		var unit_data = units[unit_id]
		_create_unit(unit_id, unit_data)

	# Create structures
	var structures = world_state.get("structures", {})
	for structure_id in structures:
		var structure_data = structures[structure_id]
		_create_structure(structure_id, structure_data)

	# Center camera on player's unit if we can find it
	_center_camera_on_player()

func _clear_world() -> void:
	for child in unit_layer.get_children():
		child.queue_free()
	for child in structure_layer.get_children():
		child.queue_free()

	unit_nodes.clear()
	structure_nodes.clear()

func _create_unit(unit_id: String, data: Dictionary) -> void:
	var unit_view = UnitView.new()
	unit_layer.add_child(unit_view)
	unit_view.update_unit_data(data)
	unit_nodes[unit_id] = unit_view

func _update_or_create_unit(unit_id: String, data: Dictionary) -> void:
	if unit_nodes.has(unit_id):
		unit_nodes[unit_id].update_unit_data(data)
	else:
		_create_unit(unit_id, data)

func _create_structure(structure_id: String, data: Dictionary) -> void:
	var structure_view = StructureView.new()
	structure_layer.add_child(structure_view)
	structure_view.update_structure_data(data)
	structure_nodes[structure_id] = structure_view

func _update_or_create_structure(structure_id: String, data: Dictionary) -> void:
	if structure_nodes.has(structure_id):
		structure_nodes[structure_id].update_structure_data(data)
	else:
		_create_structure(structure_id, data)

func _center_camera_on_player() -> void:
	var player_id = network_client.get_player_id()
	if player_id.is_empty():
		return

	# Find player's unit
	var units = world_state.get("units", {})
	for unit_id in units:
		var unit_data = units[unit_id]
		# Assuming player's unit has matching ID or is marked somehow
		# For now, just center on first soldier type unit
		if unit_data.get("type") == "soldier":
			var pos = unit_data.get("position", {})
			if pos.has("x") and pos.has("y"):
				camera.position = Vector2(pos.x, pos.y)
				break

# Chat handling
func _on_chat_sent(channel: String, message: String, champion_id: String) -> void:
	if channel == "all":
		network_client.send_chat(message)
	elif channel == "champion":
		if champion_id.is_empty():
			# Try to find first champion in world
			var units = world_state.get("units", {})
			for unit_id in units:
				var unit_data = units[unit_id]
				if unit_data.get("type") == "champion":
					champion_id = unit_id
					break

		if champion_id.is_empty():
			chat_panel.add_system_message("No champion found to chat with")
		else:
			network_client.send_chat_to_champion(champion_id, message)
