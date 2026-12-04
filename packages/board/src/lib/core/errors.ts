/*
 * What the engine refuses, each with a code. The code is the contract: an app branches on it
 * and writes its own words; the message is for a log and may change. A code is never renamed
 * once released.
 */

export type BoardErrorCode =
	/** No column has this id. */
	| 'unknown_column'
	/** No card has this id. */
	| 'unknown_card'
	/** A record with this id is already on the board. */
	| 'duplicate_id'
	/** A name or a title is empty, or longer than the board holds. */
	| 'bad_text'
	/** A card's settings are not ones its kind holds. */
	| 'bad_props'
	/** What was read is not a board file, or is of a newer version. */
	| 'bad_file';

export class BoardError extends Error {
	readonly code: BoardErrorCode;

	constructor(code: BoardErrorCode, message: string) {
		super(message);
		this.name = 'BoardError';
		this.code = code;
	}
}
