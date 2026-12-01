import './style.css';
import { initMetrika } from './analytics/metrika';
import { createGame } from './game/config';

initMetrika();
createGame('game');
