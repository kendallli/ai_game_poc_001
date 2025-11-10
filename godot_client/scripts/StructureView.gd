extends Node2D
class_name StructureView

@export var structure_id: String = ""
@export var role: String = "core"  # core, barrier, defensive

var hp: float = 100.0
var max_hp: float = 100.0

# Visual components
var sprite: ColorRect
var label: Label
var hp_bar: ColorRect
var hp_bar_bg: ColorRect

# Visual mappings
const COLORS = {
	"core": Color(0.5, 0.5, 0.5),        # Gray (castle)
	"barrier": Color(0.6, 0.4, 0.2),     # Brown (walls)
	"defensive": Color(0.4, 0.4, 0.5)    # Dark gray (towers)
}

const SIZES = {
	"core": Vector2(120, 120),
	"barrier": Vector2(80, 60),
	"defensive": Vector2(60, 80)
}

func _ready() -> void:
	z_index = -10  # Render structures below units
	_create_visuals()
	update_visuals()

func _create_visuals() -> void:
	# Main sprite (colored rectangle)
	sprite = ColorRect.new()
	add_child(sprite)

	# HP Bar background
	hp_bar_bg = ColorRect.new()
	hp_bar_bg.color = Color(0.2, 0.2, 0.2)
	hp_bar_bg.size = Vector2(50, 5)
	add_child(hp_bar_bg)

	# HP Bar
	hp_bar = ColorRect.new()
	hp_bar.color = Color(0.2, 1.0, 0.2)
	hp_bar.size = Vector2(50, 5)
	add_child(hp_bar)

	# Label
	label = Label.new()
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.add_theme_font_size_override("font_size", 9)
	add_child(label)

func update_visuals() -> void:
	var size = SIZES.get(role, Vector2(40, 40))

	# Update sprite
	sprite.size = size
	sprite.color = COLORS.get(role, Color.GRAY)
	sprite.position = -size / 2

	# Position HP bar above structure
	var bar_y = -size.y / 2 - 10
	hp_bar_bg.position = Vector2(-25, bar_y)
	hp_bar.position = Vector2(-25, bar_y)

	# Update HP bar
	var hp_ratio = hp / max_hp if max_hp > 0 else 1.0
	hp_bar.size.x = 50 * hp_ratio

	# HP bar color
	if hp_ratio > 0.6:
		hp_bar.color = Color(0.2, 1.0, 0.2)
	elif hp_ratio > 0.3:
		hp_bar.color = Color(1.0, 1.0, 0.2)
	else:
		hp_bar.color = Color(1.0, 0.2, 0.2)

	# Update label
	var label_text = ""
	match role:
		"core":
			label_text = "Castle"
		"barrier":
			label_text = "Wall"
		"defensive":
			label_text = "Tower"

	label.text = label_text
	label.position = Vector2(-25, size.y / 2 + 5)
	label.size = Vector2(50, 15)

func update_structure_data(data: Dictionary) -> void:
	structure_id = data.get("id", structure_id)
	role = data.get("role", role)
	hp = data.get("hp", hp)
	max_hp = data.get("maxHp", max_hp)

	# Update position (scale server coordinates to screen pixels)
	var pos = data.get("position", {})
	if pos.has("x") and pos.has("y"):
		const SCALE = 50.0  # Match Game.gd POSITION_SCALE
		position = Vector2(pos.x * SCALE, pos.y * SCALE)

	update_visuals()
