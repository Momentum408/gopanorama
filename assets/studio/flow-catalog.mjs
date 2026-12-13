export const ELEMENTS = [
 ['lawn','Natural lawn','Dense, soft emerald turf with crisp, gently curved edges','sprout'],
 ['stone','Stone patio','Warm ivory limestone, subtle fossil texture and narrow sand-toned joints','stone'],
 ['gravel','Gravel','Fine cream and honey-toned pea gravel with discreet steel edging','gravel'],
 ['shrubs','Bushes & shrubs','Layered silver-sage foliage, rounded evergreen shrubs and natural spacing','leaf'],
 ['grasses','Ornamental grasses','Feathery golden seed heads and soft, arching green blades','grass'],
 ['trees','Shade trees','A small-canopy specimen tree with dappled sunlight and a natural branching form','tree'],
 ['lighting','Garden lighting','Warm, understated black path lights and subtle planting uplights','light'],
 ['dining','Outdoor dining','Honey-toned teak dining table with slatted grain and ivory upholstered chairs','dining'],
 ['lounge','Lounge seating','Natural teak lounge chairs, soft ivory cushions and a pale stone side table','chair'],
 ['pergola','Pergola','Natural cedar posts and fine roof slats casting soft linear shadows','pergola'],
 ['deck','Timber deck','Warm natural timber boards with clean lines and tactile wood grain','deck'],
 ['raised-beds','Vegetable beds','Thick cedar raised beds with herbs, leafy greens and richly textured soil','bed'],
 ['kitchen','Outdoor kitchen','Compact pale-stone counter with a brushed-metal grill and timber details','kitchen'],
 ['fire','Fire pit','Low circular stone fire bowl with a clear, comfortable gathering space','fire'],
 ['water','Water feature','Small curved reflecting basin with natural stone edging and quiet water','water'],
 ['privacy','Privacy screening','Vertical cedar screens softened by climbing greenery','fence'],
 ['flowers','Flower garden','Airy lavender, restrained white flowers and seasonal pollinator planting','flower'],
 ['path','Stepping stones','Pale rectangular limestone stepping stones with generous, natural spacing','path'],
 ['play','Play space','Open, uncluttered family play area with soft natural surfacing','play'],
 ['irrigation','Irrigation','Discreet drip irrigation within planting beds; equipment hidden from view','drop'],
].map(([id,label,description,icon])=>({id,label,description,icon}));

export const LAYOUTS = [
 {id:'gather',name:'The gathering garden',tag:'Room to connect',direction:'Arrange the selected elements around a generous social heart near the house. Maintain open circulation and place quieter features toward the garden edges.'},
 {id:'retreat',name:'The quiet retreat',tag:'A softer pace',direction:'Create an intimate retreat with curved routes, soft layered edges and a calm focal area toward the rear. Separate active and restful spaces using only selected elements.'},
 {id:'modern',name:'The modern garden',tag:'Clean & considered',direction:'Organize the selected elements into balanced rectilinear zones, crisp stone edges and clear sightlines. Use restrained material transitions and generous negative space.'},
 {id:'meadow',name:'The natural garden',tag:'Loose & layered',direction:'Use gently sweeping borders, informal clusters and relaxed circulation. Give selected planting a natural rhythm without introducing unselected features.'},
 {id:'courtyard',name:'The courtyard garden',tag:'Warm & sheltered',direction:'Arrange selected elements around a cozy courtyard-like central space with a clear entry route and softened perimeter. Preserve the source property boundaries and existing structures.'},
 {id:'everyday',name:'The everyday garden',tag:'Easy to live in',direction:'Create practical connected zones with straightforward maintenance access. Keep selected useful features convenient to the house and preserve a flexible open area.'},
];

// Camera directions share one fixed scene; LAYOUTS remains for saved legacy projects.
export const VIEWS = [
 {id:'overview',name:'Overhead placement',tag:'Your plan, brought to life',direction:'Overhead bird’s-eye photograph of the complete proposed yard. Align the property orientation, house location and boundary framing with the original uploaded blueprint or aerial photo so they can be compared side by side. For a blueprint use a near-vertical plan view; for an aerial photo match its bird’s-eye pitch and orientation. Never rotate, mirror or crop away the boundary. Show all selected elements at their fixed locations. This is the master image that establishes the design.'},
 {id:'reverse-overview',name:'Reverse overview',tag:'From the other end',direction:'Elevated three-quarter view from the rear-right corner toward the house. Show the complete same yard from the opposite diagonal, including the house-side access.'},
 {id:'house-view',name:'From the house',tag:'Step outside',direction:'Wide eye-level photograph at the house-side garden entrance looking toward the rear boundary. Show the same paths, zones and planting in their original positions.'},
 {id:'garden-view',name:'Back toward home',tag:'Across your garden',direction:'Wide eye-level photograph from the rear boundary looking toward the house. Preserve the exact design and show the reverse side of its existing features.'},
 {id:'left-view',name:'Along the left side',tag:'A different perspective',direction:'Wide oblique photograph from just inside the left boundary at a modest elevated height, looking diagonally across the garden toward the right and rear. Keep several fixed landmarks visible.'},
 {id:'right-view',name:'Along the right side',tag:'See how it connects',direction:'Wide oblique photograph from just inside the right boundary at a modest elevated height, looking diagonally toward the left and house. Keep several fixed landmarks visible.'},
];
export const renderLabels=mode=>mode==='views'?VIEWS:LAYOUTS;

export const STAGES = [
 {id:'blueprint',label:'Your starting point',detail:'Blueprint or aerial photo'},
 {id:'design',label:'Your chosen design',detail:'Your approved garden and its views'},
 {id:'quote',label:'Quote & scope',detail:'Pricing, scope and documents'},
 {id:'materials',label:'Materials & schedule',detail:'Selections, orders and delivery dates'},
 {id:'construction',label:'Work in progress',detail:'Site updates and progress photos'},
 {id:'review',label:'Final walkthrough',detail:'Finishing touches and questions'},
 {id:'complete',label:'Your finished garden',detail:'Handover and the story of your project'},
];
export const MAX_ELEMENTS=8;
export const MAX_RUNS=3;
export function validElements(value){return Array.isArray(value)&&value.length>=1&&value.length<=MAX_ELEMENTS&&new Set(value).size===value.length&&value.every(id=>ELEMENTS.some(e=>e.id===id));}
export function remainingRegenerations(completed){return Math.max(0,MAX_RUNS-Math.max(1,completed));}
export const MATERIAL_STYLE='Photorealistic residential garden photography: warm ivory and pale-beige limestone with real surface variation, honey-toned natural timber grain, fine cream gravel, lush emerald grass, silver-sage shrubs, airy ornamental grasses, soft ivory upholstery, dark soil, natural leaf detail, warm late-afternoon sunlight and believable contact shadows. Use only materials corresponding to selected elements, with existing fences and trees retained where appropriate. No excessive saturation, plastic foliage, diagrams, labels, text, logos or watermarks.';
