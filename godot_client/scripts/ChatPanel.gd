extends Control
class_name ChatPanel

signal chat_sent(channel: String, message: String, champion_id: String)

@onready var chat_log: RichTextLabel = $VBox/ScrollContainer/ChatLog
@onready var input_line: LineEdit = $VBox/InputBox/LineEdit
@onready var send_button: Button = $VBox/InputBox/SendButton
@onready var channel_option: OptionButton = $VBox/InputBox/ChannelOption

var selected_champion_id: String = ""

func _ready() -> void:
	# Setup channel selector
	channel_option.clear()
	channel_option.add_item("All")
	channel_option.add_item("Champion")
	channel_option.select(0)

	# Connect signals
	send_button.pressed.connect(_on_send_pressed)
	input_line.text_submitted.connect(_on_text_submitted)

	# Add welcome message
	add_system_message("Connected to game server. Use chat to communicate!")

func _on_send_pressed() -> void:
	_send_message()

func _on_text_submitted(_text: String) -> void:
	_send_message()

func _send_message() -> void:
	var message = input_line.text.strip_edges()
	if message.is_empty():
		return

	var channel_idx = channel_option.selected
	var channel = "all" if channel_idx == 0 else "champion"

	# Emit signal for Game to handle
	chat_sent.emit(channel, message, selected_champion_id)

	# Clear input
	input_line.text = ""
	input_line.grab_focus()

func add_chat_message(player_name: String, message: String) -> void:
	var timestamp = _get_timestamp()
	chat_log.append_text("[color=#AAAAAA][%s][/color] " % timestamp)
	chat_log.append_text("[color=#4A9EFF]%s:[/color] " % player_name)
	chat_log.append_text("%s\n" % message)

func add_champion_message(champion_name: String, message: String) -> void:
	var timestamp = _get_timestamp()
	chat_log.append_text("[color=#AAAAAA][%s][/color] " % timestamp)
	chat_log.append_text("[color=#FFD700]Champion %s:[/color] " % champion_name)
	chat_log.append_text("[color=#FFEB99]%s[/color]\n" % message)

func add_system_message(message: String) -> void:
	var timestamp = _get_timestamp()
	chat_log.append_text("[color=#AAAAAA][%s][/color] " % timestamp)
	chat_log.append_text("[color=#88FF88][System][/color] ")
	chat_log.append_text("%s\n" % message)

func set_champion_target(champion_id: String, champion_name: String = "") -> void:
	selected_champion_id = champion_id
	if champion_name:
		add_system_message("Champion target set to: %s" % champion_name)

func _get_timestamp() -> String:
	var time = Time.get_time_dict_from_system()
	return "%02d:%02d" % [time.hour, time.minute]

# Called from Game when clear is needed
func clear_chat() -> void:
	chat_log.clear()
