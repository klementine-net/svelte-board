/* The library's own kinds of cards, as the engine sees them (no views). */

import type { BoardPlugin } from '../core/card-util.ts';
import { taskPlugin } from './task.ts';

export const defaultPlugins: BoardPlugin[] = [taskPlugin];
