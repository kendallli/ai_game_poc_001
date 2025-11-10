extends Node2D
class_name UnitView

@export var unit_id: String = ""
@export var unit_type: String = "soldier"  # soldier, champion, enemy
@export var archetype_id: String = ""
@export var unit_name: String = ""

var hp: float = 100.0
var max_hp: float = 100.0

# Visual components
var sprite: ColorRect
var name_label: Label
var hp_bar: ColorRect
var hp_bar_bg: ColorRect

# Color mappings
const COLORS = {
	"soldier": Color(0.3, 0.6, 1.0),      # Blue
	"champion": Color(1.0, 0.8, 0.2),     # Gold
	"enemy": Color(1.0, 0.2, 0.2)         # Red
}

const SIZES = {
	"soldier": Vector2(20, 20),
	"champion": Vector2(32, 32),
	"enemy": Vector2(24, 24)
}

func _ready() -> void:
	_create_visuals()
	update_visuals()

func _create_visuals() -> void:
	# Main sprite (colored rectangle)
	sprite = ColorRect.new()
	add_child(sprite)
	sprite.position = -SIZES.get(unit_type, Vector2(20, 20)) / 2

	# HP Bar background
	hp_bar_bg = ColorRect.new()
	hp_bar_bg.color = Color(0.2, 0.2, 0.2)
	hp_bar_bg.size = Vector2(30, 4)
	hp_bar_bg.position = Vector2(-15, -20)
	add_child(hp_bar_bg)

	# HP Bar
	hp_bar = ColorRect.new()
	hp_bar.color = Color(0.2, 1.0, 0.2)
	hp_bar.size = Vector2(30, 4)
	hp_bar.position = Vector2(-15, -20)
	add_child(hp_bar)

	# Name label (for soldiers and champions)
	if unit_type != "enemy":
		name_label = Label.new()
		name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		name_label.add_theme_font_size_override("font_size", 10)
		name_label.position = Vector2(-30, -35)
		name_label.size = Vector2(60, 15)
		add_child(name_label)

func update_visuals() -> void:
	# Update sprite
	sprite.size = SIZES.get(unit_type, Vector2(20, 20))
	sprite.color = COLORS.get(unit_type, Color.WHITE)
	sprite.position = -sprite.size / 2

	# Add outline for champions
	if unit_type == "champion":
		# Create a slightly larger background rectangle for outline effect
		if not has_node("Outline"):
			var outline = ColorRect.new()
			outline.name = "Outline"
			outline.color = Color(0.8, 0.6, 0.0)
			outline.z_index = -1
			add_child(outline)
			outline.position = -SIZES["champion"] / 2 - Vector2(2, 2)
			outline.size = SIZES["champion"] + Vector2(4, 4)

	# Update name label
	if name_label:
		name_label.text = unit_name if unit_name else unit_id.substr(0, 8)

	# Update HP bar
	var hp_ratio = hp / max_hp if max_hp > 0 else 1.0
	hp_bar.size.x = 30 * hp_ratio

	# Change HP bar color based on health
	if hp_ratio > 0.6:
		hp_bar.color = Color(0.2, 1.0, 0.2)  # Green
	elif hp_ratio > 0.3:
		hp_bar.color = Color(1.0, 1.0, 0.2)  # Yellow
	else:
		hp_bar.color = Color(1.0, 0.2, 0.2)  # Red

func update_unit_data(data: Dictionary) -> void:
	unit_id = data.get("id", unit_id)
	unit_type = data.get("type", unit_type)
	archetype_id = data.get("archetypeId", archetype_id)
	unit_name = data.get("name", unit_name)
	hp = data.get("hp", hp)
	max_hp = data.get("maxHp", max_hp)

	# Update position (scale server coordinates to screen pixels)
	var pos = data.get("position", {})
	if pos.has("x") and pos.has("y"):
		const SCALE = 50.0  # Match Game.gd POSITION_SCALE
		position = Vector2(pos.x * SCALE, pos.y * SCALE)

	update_visuals()
