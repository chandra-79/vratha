// The colours of each practice, and where its painting is kept. assets/README.md says how the paintings were made.
const { painting, COLOURS, blend } = (() => {
const blend = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('');
const COLOURS = {
  ganapati: ['#8f2b0c', '#ffb14a'], rama: ['#12523d', '#a3dfb3'], krishna: ['#0b4a58', '#86dcd4'], hanuman: ['#93350a', '#ffa35c'], shiva: ['#284a58', '#bfdfe4'], mrityunjaya: ['#553d29', '#eccfa6'],
  narayana: ['#774e00', '#ffd766'], gayatri: ['#99380c', '#ffcb75'], durga: ['#93141f', '#ff9c88'], lakshmi: ['#96224a', '#ffb7c1'], saraswati: ['#37594a', '#dfeedd'], ganga: ['#14595a', '#a5ece2'], subrahmanya: ['#1a5838', '#f5c159'], custom: ['#6d3a1c', '#f3ba83'],
};
// Each painting comes whole, cut close for the circle inside the beads, and small for the list of practices.
const painting = (id, cut = 'round') => `assets/art/${id in COLOURS ? id : 'custom'}-${cut}.webp`;
return { painting, COLOURS, blend };
})();
