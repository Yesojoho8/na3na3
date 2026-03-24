--htfhft
fx_version 'cerulean'
game 'gta5'

description 'qb-inventory reskin and recode by Yassin Mohamed and Nexus Studios'
version '1.0.0'

shared_scripts {
	'config.lua',
	'@nx-weapons/config.lua'
}

server_scripts {
	'@oxmysql/lib/MySQL.lua',
	'server/main.lua'
}

client_script 'client/main.lua'

ui_page {
	'html/ui.html'
}

files {
	'html/ui.html',
	'html/css/main.css',
	'html/js/app.js',
	'html/images/*.svg',
	'html/images/*.png',
	'html/images/*.jpg',
	'html/ammo_images/*.png',
	'html/attachment_images/*.png',
	'html/*.ttf'
}

lua54 'yes'
