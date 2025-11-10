extends Control
class_name UiHud

@onready var wave_label: Label = $TopBar/WaveLabel
@onready var time_label: Label = $TopBar/TimeLabel
@onready var gold_label: Label = $TopBar/GoldLabel
@onready var health_label: Label = $TopBar/HealthLabel
@onready var morale_label: Label = $TopBar/MoraleLabel

# Command toolbar buttons (placeholders for now)
@onready var orders_button: Button = $CommandToolbar/OrdersButton
@onready var inventory_button: Button = $CommandToolbar/InventoryButton
@onready var champion_button: Button = $CommandToolbar/ChampionButton
@onready var town_button: Button = $CommandToolbar/TownButton

func _ready() -> void:
	# Connect toolbar buttons (placeholder functionality)
	orders_button.pressed.connect(_on_orders_pressed)
	inventory_button.pressed.connect(_on_inventory_pressed)
	champion_button.pressed.connect(_on_champion_pressed)
	town_button.pressed.connect(_on_town_pressed)

	# Initialize labels
	update_top_bar({})

func update_top_bar(state: Dictionary) -> void:
	# Extract wave info (placeholder for now)
	var wave = state.get("wave", 1)
	wave_label.text = "Wave: %d" % wave

	# Extract time phase
	var time_data = state.get("time", {})
	var phase = time_data.get("phase", "day")
	var day_time = time_data.get("timeOfDay", 0.0)
	time_label.text = "Time: %s (%.1f)" % [phase.capitalize(), day_time]

	# Extract resources
	var resources = state.get("resources", {})
	var gold = resources.get("gold", 0)
	gold_label.text = "Gold: %d" % gold

	# Extract town info
	var town = state.get("town", {})
	var health = town.get("health", 100)
	var morale = town.get("morale", 100)

	health_label.text = "Health: %d" % health
	morale_label.text = "Morale: %d" % morale

	# Color code based on values
	if health < 30:
		health_label.add_theme_color_override("font_color", Color.RED)
	elif health < 60:
		health_label.add_theme_color_override("font_color", Color.YELLOW)
	else:
		health_label.add_theme_color_override("font_color", Color.GREEN)

	if morale < 30:
		morale_label.add_theme_color_override("font_color", Color.RED)
	elif morale < 60:
		morale_label.add_theme_color_override("font_color", Color.YELLOW)
	else:
		morale_label.add_theme_color_override("font_color", Color.GREEN)

# Placeholder button handlers
func _on_orders_pressed() -> void:
	print("Orders button pressed (not implemented)")

func _on_test_spawn_pressed() -> void:
	print("Test Spawn button pressed - spawning enemies")
	# Send test spawn command to server
	var game = get_node("/root/Game")
	if game and game.network_client:
		game.network_client.send_message("test_spawn_enemies", {"count": 3})

func _on_inventory_pressed() -> void:
	print("Inventory button pressed (not implemented)")

func _on_champion_pressed() -> void:
	print("Champion Info button pressed (not implemented)")

func _on_town_pressed() -> void:
	print("Town Stats button pressed (not implemented)")
