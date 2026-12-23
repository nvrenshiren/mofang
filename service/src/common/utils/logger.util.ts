import winston, { createLogger, format, transports } from "winston"
import moment from "moment"

const { combine, printf, colorize } = format
const config = {
	levels: {
		error: 0,
		debug: 1,
		warn: 2,
		data: 3,
		info: 4,
		verbose: 5,
		silly: 6,
		custom: 7
	},
	colors: {
		error: "red",
		debug: "blue",
		warn: "yellow",
		data: "grey",
		info: "green",
		verbose: "cyan",
		silly: "magenta",
		custom: "yellow"
	}
}
const timestamp = () => moment().format("YYYY-MM-DD HH:mm:ss")

const trans = [new transports.Console()]
winston.addColors(config.colors)
export default createLogger({
	level: "custom",
	levels: config.levels,
	format: combine(
		colorize({ all: true }),
		printf(info => `[${timestamp()}] ${info.level} ${info.message}`)
	),
	transports: trans,
	exitOnError: false
})
