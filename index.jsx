import React, { useState, useEffect } from 'react';
import { Trophy, Play, Check, ShieldAlert, Swords, Users, Dribbble, ArrowRight, Settings } from 'lucide-react';

const TOP_20_TEAMS = [
  "Real Madrid", "Manchester City", "Bayern de Munique", "Arsenal", 
  "Liverpool", "Paris Saint-Germain", "Inter de Milão", "Barcelona", 
  "Bayer Leverkusen", "Atlético de Madrid", "Juventus", "Milan", 
  "Napoli", "Tottenham", "Newcastle", "Aston Villa", 
  "Borussia Dortmund", "RB Leipzig", "Chelsea", "Manchester United"
];

const INITIAL_PLAYERS = ["Murcilha", "Qesley", "Varao", "Pinheiro", "Dino", "Bruninho", "Bernadolly"];

const shuffleArray = (array) => {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
};

export default function App() {
  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [phase, setPhase] = useState('registration'); // registration, eliminatorias, semifinals, final, champion
  
  const [playoffMatches, setPlayoffMatches] = useState([]);
  const [semiMatches, setSemiMatches] = useState([]);
  const [finalMatch, setFinalMatch] = useState([]);
  const [champion, setChampion] = useState(null);

  const [matchError, setMatchError] = useState(null);

  const updatePlayerName = (index, newName) => {
    const newPlayers = [...players];
    newPlayers[index] = newName;
    setPlayers(newPlayers);
  };

  const startChampionship = () => {
    // Segurança: Verificar se tem nomes vazios e se são 7 jogadores
    if (players.length !== 7 || players.some(p => p.trim() === '')) {
      setMatchError("Preencha o nome dos 7 jogadores.");
      return;
    }
    setMatchError(null);
    
    const shuffledPlayers = shuffleArray(players);

    const matches = [
      { id: 1, p1: shuffledPlayers[0], p2: shuffledPlayers[1], team1: '', team2: '', score1: '', score2: '', status: 'pending' },
      { id: 2, p1: shuffledPlayers[2], p2: shuffledPlayers[3], team1: '', team2: '', score1: '', score2: '', status: 'pending' },
      { id: 3, p1: shuffledPlayers[4], p2: shuffledPlayers[5], team1: '', team2: '', score1: '', score2: '', status: 'pending' },
      // Jogo 4: Repescagem (O jogador que sobrou espera o melhor perdedor)
      { id: 4, p1: shuffledPlayers[6], p2: 'Aguardando...', team1: '', team2: '', score1: '', score2: '', status: 'locked', isRepescagem: true }
    ];

    setPlayoffMatches(matches);
    setPhase('eliminatorias');
  };

  const getWinner = (m) => parseInt(m.score1) > parseInt(m.score2) ? m.p1 : m.p2;

  const getPlayerWins = (playerName) => {
    let wins = 0;
    const checkWin = (m) => {
      if (m && m.status === 'finished') {
        const s1 = parseInt(m.score1);
        const s2 = parseInt(m.score2);
        if (s1 > s2 && m.p1 === playerName) wins++;
        if (s2 > s1 && m.p2 === playerName) wins++;
      }
    };
    playoffMatches.forEach(checkWin);
    semiMatches.forEach(checkWin);
    finalMatch.forEach(checkWin);
    return wins;
  };

  const advanceToSemiFinals = () => {
    const winners = playoffMatches.map(m => getWinner(m));
    const shuffledWinners = shuffleArray(winners);

    setSemiMatches([
      { id: 5, p1: shuffledWinners[0], p2: shuffledWinners[1], team1: '', team2: '', score1: '', score2: '', status: 'pending' },
      { id: 6, p1: shuffledWinners[2], p2: shuffledWinners[3], team1: '', team2: '', score1: '', score2: '', status: 'pending' }
    ]);
    setPhase('semifinals');
    window.scrollTo(0, 0);
  };

  const advanceToFinal = () => {
    const winners = semiMatches.map(m => getWinner(m));
    
    setFinalMatch([
      { id: 7, p1: winners[0], p2: winners[1], team1: '', team2: '', score1: '', score2: '', status: 'pending' }
    ]);
    setPhase('final');
    window.scrollTo(0, 0);
  };

  const finishFinal = () => {
    setChampion(getWinner(finalMatch[0]));
    setPhase('champion');
    window.scrollTo(0, 0);
  };

  const updateScore = (matchList, setMatchList, id, field, value) => {
    // Apenas números
    if (value !== '' && !/^\d+$/.test(value)) return;
    
    setMatchList(prev => prev.map(m => 
      m.id === id ? { ...m, [field]: value } : m
    ));
    setMatchError(null);
  };

  const startMatch = (matchList, setMatchList, id) => {
    setMatchList(prev => {
      const usedTeams = [];
      prev.forEach(m => {
        if (m.team1) usedTeams.push(m.team1);
        if (m.team2) usedTeams.push(m.team2);
      });

      const availableTeams = TOP_20_TEAMS.filter(t => !usedTeams.includes(t));
      const shuffledAvailable = shuffleArray(availableTeams);

      return prev.map(m => 
        m.id === id ? { ...m, status: 'playing', team1: shuffledAvailable[0], team2: shuffledAvailable[1] } : m
      );
    });
  };

  const finishMatch = (matchList, setMatchList, id, currentPhase) => {
    const match = matchList.find(m => m.id === id);
    if (match.score1 === '' || match.score2 === '') {
      setMatchError(`Preencha o placar do jogo ${id}.`); return;
    }
    if (parseInt(match.score1) === parseInt(match.score2)) {
      setMatchError(`Jogo ${id}: Mata-mata não tem empate! Coloque o placar final (com pênaltis).`); return;
    }

    setMatchList(prev => {
      const updatedList = prev.map(m => m.id === id ? { ...m, status: 'finished' } : m);
      
      // Lógica Especial: Se finalizou um jogo das eliminatórias, checa se os 3 primeiros acabaram para o Melhor Perdedor
      if (currentPhase === 'eliminatorias' && id <= 3) {
        const m1 = updatedList.find(m => m.id === 1);
        const m2 = updatedList.find(m => m.id === 2);
        const m3 = updatedList.find(m => m.id === 3);
        
        if (m1.status === 'finished' && m2.status === 'finished' && m3.status === 'finished') {
          const losers = [];
          [m1, m2, m3].forEach(m => {
            const s1 = parseInt(m.score1);
            const s2 = parseInt(m.score2);
            if (s1 < s2) losers.push({ name: m.p1, gp: s1, gc: s2, sg: s1 - s2 });
            else losers.push({ name: m.p2, gp: s2, gc: s1, sg: s2 - s1 });
          });
          
          losers.sort((a, b) => b.sg - a.sg || b.gp - a.gp);
          const bestLoser = losers[0];
          
          const m4Index = updatedList.findIndex(m => m.id === 4);
          updatedList[m4Index] = {
            ...updatedList[m4Index],
            p2: bestLoser.name,
            status: 'pending'
          };
        }
      }
      return updatedList;
    });
    setMatchError(null);
  };

  const getLosersRanking = () => {
    const losers = [];
    playoffMatches.slice(0, 3).forEach(m => {
      if (m.status === 'finished') {
        const s1 = parseInt(m.score1);
        const s2 = parseInt(m.score2);
        if (s1 < s2) losers.push({ name: m.p1, gp: s1, gc: s2, sg: s1 - s2 });
        else losers.push({ name: m.p2, gp: s2, gc: s1, sg: s2 - s1 });
      }
    });
    return losers.sort((a, b) => b.sg - a.sg || b.gp - a.gp);
  };

  const losersRanking = getLosersRanking();
  const allEliminatoryMatchesFinished = playoffMatches.every(m => m.status === 'finished');
  const allSemiMatchesFinished = semiMatches.every(m => m.status === 'finished');

  const renderMatchCard = (match, list, setList, currentPhase) => {
    const isPlaying = match.status === 'playing';
    const isFinished = match.status === 'finished';
    const isLocked = match.status === 'locked';
    
    let winnerName = null;
    if (isFinished) {
      winnerName = parseInt(match.score1) > parseInt(match.score2) ? match.p1 : match.p2;
    }

    const p1Wins = getPlayerWins(match.p1);
    const p2Wins = getPlayerWins(match.p2);

    return (
      <div key={match.id} className={`bg-slate-900 rounded-xl overflow-hidden shadow-lg border transition-all duration-300 ${isPlaying ? 'border-blue-500 shadow-blue-500/20 scale-[1.02]' : isFinished ? 'border-emerald-500/50 opacity-90' : isLocked ? 'border-slate-800 opacity-60' : 'border-slate-700'}`}>
        
        {/* Header do Jogo */}
        <div className={`py-2 px-4 flex justify-between items-center ${isLocked ? 'bg-slate-800' : match.isRepescagem ? 'bg-orange-950 border-b border-orange-900/50' : 'bg-slate-950 border-b border-slate-800'}`}>
          <span className={`text-xs font-bold uppercase tracking-wider ${match.isRepescagem ? 'text-orange-500' : 'text-slate-400'}`}>
            {match.isRepescagem ? 'Repescagem (Jogo 4)' : `Jogo ${match.id}`}
          </span>
          {isFinished && <span className="text-[10px] bg-emerald-950 text-emerald-400 px-2 py-1 rounded font-bold uppercase">Encerrado</span>}
          {isLocked && <span className="text-[10px] bg-slate-700 text-slate-300 px-2 py-1 rounded font-bold uppercase flex items-center gap-1"><ShieldAlert size={12}/> Bloqueado</span>}
        </div>

        {/* Corpo do Jogo */}
        <div className="p-4 relative">
          <div className="flex justify-between items-center gap-2">
            
            {/* Player 1 */}
            <div className="flex-1 text-right">
              <div className={`font-black text-lg flex justify-end items-center gap-2 ${winnerName === match.p1 ? 'text-emerald-400' : isFinished ? 'text-slate-500' : 'text-white'}`}>
                {match.p1 !== 'Aguardando...' && (
                  <span className="text-[10px] bg-slate-800 border border-slate-700 text-slate-400 px-1.5 py-0.5 rounded shadow-inner" title="Vitórias no Torneio">{p1Wins}V</span>
                )}
                <span className="truncate">{match.p1}</span>
              </div>
              <div className="text-[10px] text-slate-400 uppercase tracking-widest mt-1 truncate" title={match.team1}>
                {match.team1 ? match.team1 : (!isLocked && !isFinished) ? <span className="animate-pulse text-blue-500/70 font-bold">A Sortear...</span> : ''}
              </div>
            </div>

            {/* Placar ou VS */}
            <div className="w-24 flex justify-center items-center gap-2">
              {(isPlaying || isFinished) ? (
                <>
                  <input type="text" value={match.score1} readOnly={isFinished}
                    onChange={(e) => updateScore(list, setList, match.id, 'score1', e.target.value)}
                    className={`w-8 h-10 text-center font-black text-xl rounded bg-slate-950 border ${winnerName === match.p1 ? 'border-emerald-500 text-emerald-400' : 'border-slate-700 text-white'} focus:outline-none focus:border-blue-500`} />
                  <span className="text-slate-600 font-bold text-sm">X</span>
                  <input type="text" value={match.score2} readOnly={isFinished}
                    onChange={(e) => updateScore(list, setList, match.id, 'score2', e.target.value)}
                    className={`w-8 h-10 text-center font-black text-xl rounded bg-slate-950 border ${winnerName === match.p2 ? 'border-emerald-500 text-emerald-400' : 'border-slate-700 text-white'} focus:outline-none focus:border-blue-500`} />
                </>
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-500 font-black text-xs">
                  VS
                </div>
              )}
            </div>

            {/* Player 2 */}
            <div className="flex-1 text-left">
              <div className={`font-black text-lg flex justify-start items-center gap-2 ${winnerName === match.p2 ? 'text-emerald-400' : isFinished ? 'text-slate-500' : 'text-white'}`}>
                <span className="truncate">{match.p2}</span>
                {match.p2 !== 'Aguardando...' && (
                  <span className="text-[10px] bg-slate-800 border border-slate-700 text-slate-400 px-1.5 py-0.5 rounded shadow-inner" title="Vitórias no Torneio">{p2Wins}V</span>
                )}
              </div>
              <div className="text-[10px] text-slate-400 uppercase tracking-widest mt-1 truncate" title={match.team2}>
                {match.team2 ? match.team2 : (!isLocked && !isFinished) ? <span className="animate-pulse text-blue-500/70 font-bold">A Sortear...</span> : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Botões de Ação */}
        {!isFinished && !isLocked && (
          <div className="px-4 pb-4 flex justify-center">
             {!isPlaying ? (
               <button onClick={() => startMatch(list, setList, match.id)} className="flex items-center justify-center gap-2 w-full py-2 bg-blue-900/30 text-blue-400 hover:bg-blue-600 hover:text-white rounded border border-blue-900 transition-colors text-sm font-bold uppercase">
                 <Play size={16} /> Iniciar Partida
               </button>
             ) : (
               <button onClick={() => finishMatch(list, setList, match.id, currentPhase)} className="flex items-center justify-center gap-2 w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded shadow-lg shadow-emerald-900/50 transition-colors text-sm font-bold uppercase">
                 <Check size={16} /> Finalizar Partida
               </button>
             )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        
        {/* HEADER GERAL */}
        <header className="flex flex-col items-center justify-center mb-12">
          <div className="bg-gradient-to-br from-blue-600 to-purple-600 p-4 rounded-2xl shadow-2xl shadow-blue-900/20 mb-4">
            <Trophy size={48} className="text-white" />
          </div>
          <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 text-center">
            Copa FC 26
          </h1>
          <p className="text-slate-500 font-medium tracking-widest uppercase text-sm mt-2">Mata-Mata Edition</p>
        </header>

        {/* MENSAGEM DE ERRO (Placar igual, etc) */}
        {matchError && (
          <div className="bg-red-950/80 border border-red-900 text-red-200 p-4 rounded-xl mb-6 flex items-center justify-center gap-2 animate-bounce">
            <ShieldAlert size={20} />
            <span className="font-bold">{matchError}</span>
          </div>
        )}

        {/* TELA DE REGISTRO */}
        {phase === 'registration' && (
          <div className="bg-slate-900 border border-slate-800 p-6 md:p-8 rounded-2xl shadow-xl max-w-xl mx-auto">
            <div className="text-center mb-6">
              <Users size={32} className="mx-auto text-blue-500 mb-4" />
              <h2 className="text-2xl font-black uppercase tracking-wider mb-2">Registro de Jogadores</h2>
              <p className="text-slate-400 text-sm">Edite os nomes dos 7 participantes. Os times serão sorteados a cada partida.</p>
            </div>
            
            <div className="flex flex-col gap-3 mb-8">
              {players.map((p, i) => (
                <div key={i} className="flex items-center gap-3 bg-slate-950 p-2 rounded-xl border border-slate-800 transition-colors focus-within:border-blue-500 focus-within:shadow-[0_0_10px_rgba(59,130,246,0.2)]">
                  <span className="text-slate-600 font-black text-sm w-6 text-center">{i + 1}</span>
                  <input 
                    type="text" 
                    value={p}
                    onChange={(e) => updatePlayerName(i, e.target.value)}
                    placeholder={`Nome do Jogador ${i + 1}`}
                    className="flex-1 bg-transparent border-none text-white font-bold text-lg px-2 py-1 outline-none placeholder:text-slate-700"
                  />
                </div>
              ))}
            </div>

            <button 
              onClick={startChampionship}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white py-4 rounded-xl font-black uppercase tracking-wider text-lg shadow-lg shadow-emerald-900/50 transition-all hover:scale-[1.02]"
            >
              Sortear Chaves e Iniciar
            </button>
          </div>
        )}

        {/* TELA DE ELIMINATORIAS E REPESCAGEM */}
        {phase === 'eliminatorias' && (
          <div className="space-y-6">
            
            {/* TABELA DE PERDEDORES SEMPRE NO TOPO */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-lg mb-6">
               <div className="flex items-center gap-4 mb-3">
                  <h3 className="text-sm font-bold text-slate-400 uppercase">Tabela de Perdedores (Disputando a Repescagem)</h3>
                  <div className="flex-1 h-px bg-slate-700"></div>
               </div>
               
               {losersRanking.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center bg-slate-950 py-4 rounded-lg border border-slate-800">
                    Nenhum jogo finalizado ainda. Os perdedores das partidas aparecerão aqui.
                  </p>
               ) : (
                  <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden shadow-inner">
                     <table className="w-full text-xs text-left">
                        <thead className="bg-slate-900 text-slate-400 uppercase border-b border-slate-800">
                           <tr>
                              <th className="px-3 py-2">Jogador</th>
                              <th className="px-2 py-2 text-center" title="Saldo de Gols">SG</th>
                              <th className="px-2 py-2 text-center" title="Gols Pró">GP</th>
                              <th className="px-2 py-2 text-center" title="Gols Contra">GC</th>
                           </tr>
                        </thead>
                        <tbody>
                           {losersRanking.map((loser, idx) => (
                              <tr key={loser.name} className={`border-b border-slate-800/50 last:border-0 ${idx === 0 ? 'bg-orange-900/20' : ''}`}>
                                 <td className="px-3 py-2 font-medium flex items-center gap-2">
                                    {idx === 0 ? <span className="text-orange-500 font-black text-[10px] bg-orange-950/50 px-1.5 py-0.5 rounded border border-orange-900/50">1º (Salvo)</span> : <span className="text-slate-500 font-bold">{idx + 1}º</span>}
                                    <span className={idx === 0 ? 'text-orange-300 font-bold' : 'text-slate-300'}>{loser.name}</span>
                                 </td>
                                 <td className="px-2 py-2 text-center font-bold text-slate-200">{loser.sg}</td>
                                 <td className="px-2 py-2 text-center text-slate-400">{loser.gp}</td>
                                 <td className="px-2 py-2 text-center text-slate-400">{loser.gc}</td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               )}
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Coluna 1: Rodada Inicial */}
              <div className="space-y-4">
                 <div className="flex items-center gap-4 mb-2">
                    <h3 className="text-sm font-bold text-slate-400 uppercase flex items-center gap-2"><Swords size={16}/> Jogos Iniciais</h3>
                    <div className="flex-1 h-px bg-slate-700"></div>
                 </div>
                 {playoffMatches.slice(0, 3).map(m => renderMatchCard(m, playoffMatches, setPlayoffMatches, 'eliminatorias'))}
              </div>

              {/* Coluna 2: Repescagem */}
              <div className="space-y-4">
                 <div className="flex items-center gap-4 mb-2">
                    <h3 className="text-sm font-bold text-orange-400 uppercase flex items-center gap-2"><Dribbble size={16}/> A Repescagem</h3>
                    <div className="flex-1 h-px bg-orange-900/50"></div>
                 </div>
                 <p className="text-xs text-slate-500 mb-4 bg-slate-900 p-3 rounded-lg border border-slate-800">
                   O 7º jogador sorteado aguarda o <strong>Melhor dos Derrotados</strong> (Líder da tabela acima).
                 </p>
                 {renderMatchCard(playoffMatches[3], playoffMatches, setPlayoffMatches, 'eliminatorias')}
              </div>
            </div>

            <hr className="border-slate-800 my-8" />

            <div className="pt-2 flex justify-center">
               <button 
                  onClick={advanceToSemiFinals}
                  disabled={!allEliminatoryMatchesFinished}
                  className={`px-8 py-4 rounded-xl font-black uppercase tracking-wider transition-all duration-300 shadow-lg flex items-center gap-3 ${allEliminatoryMatchesFinished ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/30 hover:scale-105' : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'}`}
               >
                  Avançar para Semifinais <ArrowRight size={20} />
               </button>
            </div>
          </div>
        )}

        {/* TELA DE SEMIFINAIS */}
        {phase === 'semifinals' && (
          <div className="space-y-6 max-w-2xl mx-auto">
            <div className="flex flex-col items-center mb-6">
               <h2 className="text-2xl font-black text-white uppercase tracking-wider">Semifinais</h2>
               <p className="text-slate-400 text-sm mt-1">Sorteio de novos times no Início da Partida!</p>
            </div>
            
            {/* Aviso Importante de Configuração */}
            <div className="bg-orange-950/40 border border-orange-900 p-5 rounded-2xl mb-8 shadow-lg">
               <div className="flex items-center justify-center gap-3 text-orange-500 font-black uppercase tracking-widest mb-2 text-lg">
                  <Settings size={24} className="animate-spin-slow" />
                  Aviso: Regras do Jogo
               </div>
               <p className="text-center text-sm text-orange-200/80 leading-relaxed max-w-lg mx-auto">
                 Antes de iniciar as semifinais, não se esqueçam de configurar as regras do EA FC 26 para <strong>Mata-Mata Clássico</strong> (Com Prorrogação e Pênaltis). O campeonato chegou na fase onde não existe mais empate!
               </p>
            </div>
            
            <div className="space-y-6">
              {semiMatches.map(m => renderMatchCard(m, semiMatches, setSemiMatches, 'semifinals'))}
            </div>

            <hr className="border-slate-800 my-8" />

            <div className="flex justify-center">
               <button 
                  onClick={advanceToFinal}
                  disabled={!allSemiMatchesFinished}
                  className={`px-8 py-4 rounded-xl font-black uppercase tracking-wider transition-all duration-300 shadow-lg flex items-center gap-3 ${allSemiMatchesFinished ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-purple-500/30 hover:scale-105' : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'}`}
               >
                  Avançar para Grande Final <ArrowRight size={20} />
               </button>
            </div>
          </div>
        )}

        {/* TELA DA GRANDE FINAL */}
        {phase === 'final' && finalMatch.length > 0 && (
          <div className="space-y-6 max-w-xl mx-auto text-center">
            <div className="mb-8">
               <Trophy size={48} className="text-yellow-500 mx-auto mb-4 drop-shadow-[0_0_15px_rgba(234,179,8,0.5)]" />
               <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-600 uppercase tracking-widest">
                 A Grande Final
               </h2>
               <p className="text-slate-400 text-sm mt-2">Último sorteio de times. Quem leva a taça?</p>
            </div>

            <div className="transform scale-105 my-8 text-left">
               {renderMatchCard(finalMatch[0], finalMatch, setFinalMatch, 'final')}
            </div>

            {finalMatch[0].status === 'finished' && (
               <button 
                  onClick={finishFinal}
                  className="w-full py-4 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-yellow-950 rounded-xl font-black uppercase tracking-widest text-lg shadow-xl shadow-yellow-500/30 transition-all hover:scale-105"
               >
                  Consagrar Campeão
               </button>
            )}
          </div>
        )}

        {/* TELA DE CAMPEÃO */}
        {phase === 'champion' && (
          <div className="text-center py-12 animate-in fade-in zoom-in duration-700">
             <div className="relative inline-block mb-8">
                <div className="absolute inset-0 bg-yellow-500 blur-3xl opacity-20 rounded-full"></div>
                <Trophy size={120} className="text-yellow-400 relative z-10 drop-shadow-[0_0_25px_rgba(234,179,8,0.8)]" />
             </div>
             
             <h2 className="text-sm font-bold text-slate-400 uppercase tracking-[0.3em] mb-2">Campeão Oficial</h2>
             <h1 className="text-6xl md:text-8xl font-black text-white uppercase tracking-tighter mb-4 drop-shadow-lg">
                {champion}
             </h1>
             <p className="text-slate-500">Parabéns por dominar a Copa FC 26 com incríveis <span className="font-bold text-yellow-500">{getPlayerWins(champion)}</span> vitórias!</p>

             <button 
                onClick={() => window.location.reload()}
                className="mt-12 px-6 py-3 border border-slate-700 hover:bg-slate-800 text-slate-300 rounded-lg font-bold transition-colors"
             >
                Jogar Novo Campeonato
             </button>
          </div>
        )}

      </div>
    </div>
  );
}
