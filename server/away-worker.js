import { parentPort, workerData } from 'node:worker_threads';
import { farmAway } from '../src/rules/away.js';

parentPort.postMessage(farmAway(workerData.progress, workerData.minutes));
