import React, { useEffect, useMemo, useRef, useState } from 'react';

const THEMES = {
  nomes: { label: 'Nomes', icon: '👤', words: ['ANA', 'BRUNO', 'CARLA', 'DAVI', 'ELISA', 'FELIPE', 'GABRIEL', 'HELENA', 'IGOR', 'JULIA', 'LUCAS', 'MARINA', 'MIGUEL', 'RAFAEL', 'SOFIA'] },
  cidades: { label: 'Cidades', icon: '🏙️', words: ['RECIFE', 'SALVADOR', 'MANAUS', 'CURITIBA', 'FORTALEZA', 'NATAL', 'VITORIA', 'BELEM', 'GOIANIA', 'LISBOA', 'LONDRINA', 'CAMPINAS'] },
  times: { label: 'Times', icon: '⚽', words: ['FLAMENGO', 'PALMEIRAS', 'CORINTHIANS', 'GREMIO', 'CRUZEIRO', 'SANTOS', 'BAHIA', 'VASCO', 'BOTAFOGO', 'ATLETICO', 'INTERNACIONAL'] },
  objetos: { label: 'Objetos', icon: '🎒', words: ['CADEIRA', 'JANELA', 'TECLADO', 'CADERNO', 'GARRAFA', 'TESOURA', 'MOCHILA', 'RELOGIO', 'VIOLAO', 'LANTERNA', 'ESCOVA', 'CAMERA'] },
  frutas: { label: 'Frutas', icon: '🍉', words: ['ABACAXI', 'BANANA', 'MORANGO', 'MELANCIA', 'LARANJA', 'UVA', 'MANGA', 'ACEROLA', 'GOIABA', 'KIWI', 'PESSEGO', 'TANGERINA'] },
};
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIRECTIONS = [[0, 1], [1, 0], [1, 1], [1, -1]];
const keyOf = ({ row, column }) => `${row}-${column}`;
const shuffle = (items) => [...items].sort(() => Math.random() - 0.5);

function createGame(wordCount, pool) {
  const words = shuffle(pool).slice(0, wordCount);
  const size = wordCount <= 4 ? 10 : wordCount <= 6 ? 12 : 15;
  for (let boardAttempt = 0; boardAttempt < 50; boardAttempt += 1) {
    const grid = Array.from({ length: size }, () => Array(size).fill(''));
    let allPlaced = true;
    for (const word of words) {
      let placed = false;
      for (let attempt = 0; attempt < 300 && !placed; attempt += 1) {
        const [dr, dc] = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
        const row = Math.floor(Math.random() * size);
        const column = Math.floor(Math.random() * size);
        const endRow = row + dr * (word.length - 1);
        const endColumn = column + dc * (word.length - 1);
        if (endRow < 0 || endRow >= size || endColumn < 0 || endColumn >= size) continue;
        const cells = word.split('').map((_, index) => [row + dr * index, column + dc * index]);
        if (cells.every(([r, c], index) => !grid[r][c] || grid[r][c] === word[index])) {
          cells.forEach(([r, c], index) => { grid[r][c] = word[index]; });
          placed = true;
        }
      }
      if (!placed) { allPlaced = false; break; }
    }
    if (allPlaced) return { words, size, grid: grid.map((line) => line.map((letter) => letter || LETTERS[Math.floor(Math.random() * LETTERS.length)])) };
  }
  throw new Error('Não foi possível montar a grade. Tente um novo jogo.');
}

function lineBetween(start, end) {
  const rowDistance = end.row - start.row;
  const columnDistance = end.column - start.column;
  const steps = Math.max(Math.abs(rowDistance), Math.abs(columnDistance));
  if (!steps || (rowDistance && columnDistance && Math.abs(rowDistance) !== Math.abs(columnDistance))) return [];
  const dr = Math.sign(rowDistance);
  const dc = Math.sign(columnDistance);
  return Array.from({ length: steps + 1 }, (_, index) => ({ row: start.row + dr * index, column: start.column + dc * index }));
}

export default function App() {
  const [wordCount, setWordCount] = useState(6);
  const [theme, setTheme] = useState('frutas');
  const [game, setGame] = useState(() => createGame(6, THEMES.frutas.words));
  const [found, setFound] = useState([]);
  const [selected, setSelected] = useState([]);
  const [foundLines, setFoundLines] = useState([]);
  const [start, setStart] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [tip, setTip] = useState(0);
  const startRef = useRef(null);

  useEffect(() => {
    if (found.length === game.words.length) return undefined;
    const interval = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(interval);
  }, [found.length, game.words.length]);

  const highlighted = useMemo(
    () => new Set([...selected, ...foundLines.flat()].map(keyOf)),
    [selected, foundLines],
  );
  const remaining = game.words.filter((word) => !found.includes(word));

  function newGame(nextWordCount = wordCount, nextTheme = theme) {
    setGame(createGame(nextWordCount, THEMES[nextTheme].words));
    setFound([]); setSelected([]); setFoundLines([]); setStart(null); setSeconds(0); setTip(0);
  }

  function checkLine(cells) {
    if (!cells.length) return;
    const text = cells.map(({ row, column }) => game.grid[row][column]).join('');
    const reverse = [...text].reverse().join('');
    const word = game.words.find((item) => !found.includes(item) && (item === text || item === reverse));
    if (word) {
      setFound((items) => [...items, word]);
      setFoundLines((lines) => [...lines, cells]);
    }
  }

  function finishSelection() {
    if (dragging) checkLine(selected);
    setDragging(false); startRef.current = null; setStart(null);
  }

  function clickCell(cell) {
    if (dragging) return;
    if (start) {
      const line = lineBetween(start, cell);
      setSelected(line); checkLine(line); setSelected([]); setStart(null);
    } else {
      setStart(cell); setSelected([cell]);
    }
  }

  const currentTip = remaining[tip % Math.max(remaining.length, 1)];
  const completed = found.length === game.words.length;
  const nextLevel = wordCount === 4 ? 6 : 10;

  function advanceLevel() {
    setWordCount(nextLevel);
    newGame(nextLevel, theme);
  }

  return <main className="page">
    <section className="hero">
      <span className="eyebrow">JOGO DE PALAVRAS</span>
      <h1>Caça <span>Palavras</span></h1>
      <p>Escolha um tema, prepare o olhar e encontre todas as palavras.</p>
    </section>

    <section className="controls" aria-label="Configuração do jogo">
      <label htmlFor="theme">Tema</label>
      <select id="theme" value={theme} onChange={(event) => setTheme(event.target.value)}>
        {Object.entries(THEMES).map(([id, item]) => <option key={id} value={id}>{item.icon} {item.label}</option>)}
      </select>
      <label htmlFor="word-count">Quantidade de palavras</label>
      <select id="word-count" value={wordCount} onChange={(event) => setWordCount(Number(event.target.value))}>
        <option value={4}>4 palavras</option><option value={6}>6 palavras</option><option value={10}>10 palavras</option>
      </select>
      <button onClick={() => newGame()}>Novo jogo</button>
    </section>

    <section className="game-area">
      <div className="board-wrap">
        <div className="stats"><span>⏱️ Tempo <strong>{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</strong></span><span>{found.length}/{game.words.length} encontradas</span></div>
        <div className="board" style={{ gridTemplateColumns: `repeat(${game.size}, 1fr)` }} onMouseLeave={finishSelection}>
          {game.grid.map((row, rowIndex) => row.map((letter, columnIndex) => {
            const cell = { row: rowIndex, column: columnIndex };
            return <button key={keyOf(cell)} className={`cell ${highlighted.has(keyOf(cell)) ? 'selected' : ''}`} aria-label={`Letra ${letter}`}
              onMouseDown={() => { startRef.current = cell; setDragging(true); setSelected([cell]); }}
              onMouseEnter={() => { if (startRef.current) setSelected(lineBetween(startRef.current, cell)); }}
              onMouseUp={finishSelection} onClick={() => clickCell(cell)}>{letter}</button>;
          }))}
        </div>
      </div>
      <aside className="words">
        <h2>{THEMES[theme].icon} {THEMES[theme].label}</h2><p className="instruction">Arraste pela grade ou clique na primeira e na última letra.</p>
        <ul>{game.words.map((word) => <li key={word} className={found.includes(word) ? 'found' : ''}>{word}</li>)}</ul>
        {/* {currentTip && <div className="tips"><span>💡 Dica</span><p>A próxima palavra tem <strong>{currentTip.length} letras</strong> e começa com <strong>{currentTip[0]}</strong>.</p><button onClick={() => setTip((value) => value + 1)}>Outra dica</button></div>} */}
      </aside>
    </section>
    {completed && <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="victory-title">
      <section className="victory-modal">
        <span className="victory-icon" aria-hidden="true">🎉</span>
        <h2 id="victory-title">Parabéns, você concluiu!</h2>
        <p>Seu tempo foi <strong>{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</strong>.</p>
        <p className="next-question">Vamos para um nível maior?</p>
        <button onClick={advanceLevel}>{wordCount === 10 ? 'Jogar novamente' : `Ir para ${nextLevel} palavras`}</button>
      </section>
    </div>}
  </main>;
}
