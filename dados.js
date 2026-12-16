/* Dados fixos do app: perfis, paleta, ícones de traço, exercícios, treinos A/B, níveis e técnicas. */
window.TA = window.TA || {};
{
const TA = window.TA;

/* av = personagem padrão; cada um muda o seu na aba Perfil */
TA.PERFIS = [
  { id: 'giuseppe', nome: 'Giuseppe', cor: '#4640de', av: { pele: 0, cabelo: 'topete', tom: 'escuro', barba: 'curta', acessorio: 'nenhum' } },
  { id: 'fabio', nome: 'Fábio', cor: '#8a84f0', av: { pele: 1, cabelo: 'curto', tom: 'escuro', barba: 'nenhuma', acessorio: 'nenhum' } }
];

/* paleta enxuta, da mesma família do azul-violeta */
TA.CORES = { '#4640de': 'Índigo', '#8a84f0': 'Lilás', '#2f86f0': 'Azul', '#23254a': 'Grafite' };

/* ícones de traço */
const IC = {
  check: 'M5 12.5l4.5 4.5L19 7.5', play: 'M8 5.5v13l10.5-6.5z', pausa: 'M9 6v12M15 6v12', pular: 'M6 6.5v11l8-5.500zM18 6.500v11', x: 'M7 7l10 10M17 7L7 17',
  esq: 'M14 7l-5 5 5 5', dir: 'M10 7l5 5-5 5', baixo: 'M7 10l5 5 5-5', lixo: 'M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7M10.500 11v5M13.500 11v5', camera: 'M4 8.500h3.500L9 6h6l1.500 2.500H20v10H4zM12 10.500a3 3 0 1 0 0 6a3 3 0 0 0 0-6'
};
TA.ic = n => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '"/></svg>';

/* Grupos musculares (id, nome) */
TA.MUSC = [
  ['peito', 'Peito'], ['costas', 'Costas'], ['ombros', 'Ombros'], ['biceps', 'Bíceps'],
  ['triceps', 'Tríceps'], ['abdomen', 'Abdômen'], ['quadriceps', 'Quadríceps'], ['posterior', 'Posterior'],
  ['gluteos', 'Glúteos'], ['adutores', 'Adutores'], ['abdutores', 'Abdutores'], ['panturrilha', 'Panturrilha']
];

/* Exercícios: priorizando máquinas. comp = composto (multiarticular). musc = peso do estímulo por músculo. */
TA.EX = {
  supino_maq: { nome: 'Supino reto na máquina', comp: 1, musc: { peito: 1, triceps: .4, ombros: .3 }, dica: 'Escápulas presas no banco. Desça até alongar o peito e empurre sem travar o cotovelo.' },
  peck_deck: { nome: 'Crucifixo na máquina (peck deck)', musc: { peito: 1, ombros: .2 }, dica: 'Cotovelos levemente flexionados. Segure 1 s com o peito contraído.' },
  puxada: { nome: 'Puxada frontal na polia', comp: 1, musc: { costas: 1, biceps: .4 }, dica: 'Peito para cima, puxe a barra até o queixo levando os cotovelos para baixo.' },
  remada: { nome: 'Remada baixa sentada (máquina)', comp: 1, musc: { costas: 1, biceps: .3, ombros: .2 }, dica: 'Coluna neutra. Puxe com os cotovelos rentes ao corpo e aperte as escápulas.' },
  desenv: { nome: 'Desenvolvimento na máquina', comp: 1, musc: { ombros: 1, triceps: .4 }, dica: 'Costas bem apoiadas. Desça até a linha da orelha.' },
  elev_lat: { nome: 'Elevação lateral (máquina ou cabo)', musc: { ombros: 1 }, dica: 'Suba até a linha do ombro sem balançar o tronco.' },
  rosca: { nome: 'Rosca bíceps na máquina (Scott)', musc: { biceps: 1 }, dica: 'Desça controlando em 2–3 s, sem tirar o braço do apoio.' },
  triceps_polia: { nome: 'Tríceps na polia com corda', musc: { triceps: 1 }, dica: 'Cotovelos colados ao corpo. Abra a corda no fim do movimento.' },
  abd_maq: { nome: 'Abdominal na máquina', musc: { abdomen: 1 }, dica: 'Enrole a coluna e solte o ar ao contrair. Carga alta, 12–15 reps.' },
  elev_pernas: { nome: 'Elevação de pernas nas paralelas', semCarga: 1, musc: { abdomen: 1 }, dica: 'Joelhos acima do quadril, sem embalo. Vá até a falha.' },
  leg_press: { nome: 'Leg press 45°', comp: 1, musc: { quadriceps: 1, gluteos: .6, adutores: .3, posterior: .2 }, dica: 'Pés na largura do quadril. Desça até uns 90° sem descolar o quadril do banco.' },
  extensora: { nome: 'Cadeira extensora', musc: { quadriceps: 1 }, dica: 'Segure 1 s em cima e desça em 2–3 s.' },
  flexora: { nome: 'Mesa flexora', musc: { posterior: 1, panturrilha: .2 }, dica: 'Quadril colado no banco. Volte devagar.' },
  pelvica: { nome: 'Elevação pélvica na máquina', comp: 1, musc: { gluteos: 1, posterior: .3 }, dica: 'Queixo para baixo. Suba até alinhar o tronco e contraia o glúteo 1 s.' },
  adutora: { nome: 'Cadeira adutora', musc: { adutores: 1 }, dica: 'Feche as pernas forte e controle a volta.' },
  abdutora: { nome: 'Cadeira abdutora', musc: { abdutores: 1, gluteos: .4 }, dica: 'Tronco um pouco à frente pega mais glúteo.' },
  pant_pe: { nome: 'Panturrilha em pé na máquina', musc: { panturrilha: 1 }, dica: 'Pausa de 1–2 s embaixo, bem alongado. Suba o máximo.' },
  pant_sent: { nome: 'Panturrilha sentado', musc: { panturrilha: 1 }, dica: 'Amplitude total e cadência lenta.' }
};

/* Treinos. bi = bi-set (mesma letra = faz um e emenda no outro sem descanso). */
TA.TREINOS = {
  A: { nome: 'Treino A', sub: 'Superiores', itens: [
    { ex: 'supino_maq', s: 4, r: '8–12', modo: 'piramide' },
    { ex: 'peck_deck', s: 3, r: '10–15' },
    { ex: 'puxada', s: 4, r: '8–12', modo: 'piramide' },
    { ex: 'remada', s: 3, r: '10–12' },
    { ex: 'desenv', s: 3, r: '8–12' },
    { ex: 'elev_lat', s: 3, r: '12–15' },
    { ex: 'rosca', s: 3, r: '10–12', bi: 'b1' },
    { ex: 'triceps_polia', s: 3, r: '10–12', bi: 'b1' },
    { ex: 'abd_maq', s: 3, r: '12–15', bi: 'b2' },
    { ex: 'elev_pernas', s: 3, r: 'máx', bi: 'b2' }
  ] },
  B: { nome: 'Treino B', sub: 'Inferiores', itens: [
    { ex: 'leg_press', s: 5, r: '10–12', modo: 'piramide' },
    { ex: 'extensora', s: 3, r: '12–15' },
    { ex: 'flexora', s: 4, r: '10–12' },
    { ex: 'pelvica', s: 4, r: '10–12' },
    { ex: 'adutora', s: 3, r: '12–15', bi: 'b1' },
    { ex: 'abdutora', s: 3, r: '12–15', bi: 'b1' },
    { ex: 'pant_pe', s: 4, r: '12–20' },
    { ex: 'pant_sent', s: 3, r: '15–20' }
  ] }
};

TA.RACIONAL = [
  'Máquinas primeiro: mais seguras perto da falha e rápidas de ajustar, o que ajuda a fechar em cerca de 70 min.',
  'Compostos no começo, com o corpo descansado (supino, puxada, leg press). Isoladores depois.',
  'O leg press é o carro-chefe do B: 5 séries em pirâmide já pegam quadríceps, glúteo e adutor de uma vez.',
  'Bi-sets (bíceps + tríceps, adutora + abdutora, abdominais) economizam tempo sem perder volume.',
  'Abdômen e panturrilha aguentam muito: reps altas, pausa no alongamento e falha na última série.',
  'Depois da musculação, 30 min de cardio à escolha (bike, esteira, escada).'
];

TA.NIVEIS = {
  leve: { nome: 'Leve', desc: 'Recuperação: uma série a menos por exercício, 12–15 reps, parando 2–3 reps antes da falha. Sem técnicas avançadas.' },
  padrao: { nome: 'Padrão', desc: 'O plano como foi montado: pirâmide nos compostos e falha na última série de abdômen e panturrilha.' },
  pesado: { nome: 'Pesado', desc: 'Pirâmide nos compostos, rest-pause na última série deles e drop set na última dos isoladores.' }
};

TA.TEC = {
  normal: { nome: 'Normal', dica: '' },
  drop: { nome: 'Drop', dica: 'Drop set: vá até a falha, tire uns 25% do peso e vá de novo. Repita 2 vezes.' },
  restpause: { nome: 'R-pausa', dica: 'Rest-pause: vá até a falha, descanse 15 s, faça mais reps. Repita 2 vezes.' },
  falha: { nome: 'Falha', dica: 'Até a falha: pare só quando não sair mais uma rep com boa forma.' }
};
TA.TEC_ORDEM = ['normal', 'drop', 'restpause', 'falha'];

TA.MODOS = {
  reta: { nome: 'Retas', dica: 'Mesmo peso em todas as séries.' },
  piramide: { nome: 'Pirâmide ↑', dica: 'Escalar peso: começa leve com mais reps e sobe a carga a cada série (+10% aprox.).' },
  piramide_desc: { nome: 'Pirâmide ↓', dica: 'Começa pesado com poucas reps e tira carga a cada série.' }
};

TA.CANSACO = [
  { id: 'leve', nome: 'De boa', desc: 'Ainda sobrava gás', s: 90 },
  { id: 'medio', nome: 'Médio', desc: 'Puxado, mas sob controle', s: 120 },
  { id: 'muito', nome: 'Muito cansado', desc: 'Fui no limite', s: 180 }
];
TA.CARDIO_MIN = 30;

/* utilitários */
TA.esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
TA.pad = n => String(n).padStart(2, '0');
TA.hojeStr = (d = new Date()) => d.getFullYear() + '-' + TA.pad(d.getMonth() + 1) + '-' + TA.pad(d.getDate());
TA.parseDia = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
TA.mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + TA.pad(s % 60); };
TA.num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
TA.kg = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
TA.arred = n => Math.round(n / 2.5) * 2.5;
TA.MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
TA.diasAtras = s => Math.round((TA.parseDia(TA.hojeStr()) - TA.parseDia(s)) / 864e5);
TA.quando = s => { const d = TA.diasAtras(s); return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : 'há ' + d + ' dias'; };
TA.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
