// Every track on the radio, who made it and what allows it to be used here. The credits page is made from this list.
const C='https://archive.org/details/musopen-chopin',m=(f,t)=>({f,t,by:'Frédéric Chopin, recorded for Musopen',lic:'CC0 1.0',url:C}),o=(f,t)=>({f,t,by:'Made for this game with code',lic:'Original'});
export const TRACKS={
 classical:[m('c1','Nocturne in E flat, Op. 9 No. 2'),m('c2','Nocturne in D flat, Op. 27 No. 2'),m('c3','Nocturne in B flat minor, Op. 9 No. 1'),m('c4','Nocturne in F minor, Op. 55 No. 1'),m('c5','Prelude in D flat, Op. 28 No. 15'),m('c6','Prelude in F sharp, Op. 28 No. 13'),m('c7','Prelude in A flat, Op. 28 No. 17'),m('c8','Nocturne in B, Op. 32 No. 1')],
 lofi:[o('lofi1','Void Deck Morning'),o('lofi2','Kopi Peng'),o('lofi3','Rain on Block 306')],
 synth:[o('synth1','Avenue 3, Green All the Way'),o('synth2','Causeway Lights'),o('synth3','Last Bus Home')],
 calm:[o('calm1','Admiralty at Dawn'),o('calm2','After the Storm'),o('calm3','Rain Trees')]};
