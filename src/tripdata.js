// The trips. Places are real and checked (docs/PLACES.md). The reasons are ours.
const E='Everyday',F='Food',S='Shopping',L='Landmarks',N='Nature',D='Long drives';
const GO=[
['Woodlands Bus Interchange',E,'Your cousin is coming in by bus. Go and fetch them, their bag is heavy.'],
['Woodlands MRT',E,'Drop Dad at the station so he can beat the crowd.'],
['Marsiling MRT',E,'Your sister left her umbrella in the car. She is waiting at the station.'],
['Admiralty MRT',E,'Auntie takes the train home today. Pick her up near the station.'],
['Woodlands South MRT',E,'A quiet drive down to the Thomson line station.'],
['Woodlands Regional Library',E,'Three books are due today. Better return them first.'],
['Woodlands Polyclinic',E,'Grandma has a check-up. Drive gently, she likes it smooth.'],
['Woodlands Central Post Office',E,'There is a parcel to post before the queue gets long.'],
['Woodgrove Community Centre',E,'Badminton court is booked. Bring your racket.'],
['Woodlands Galaxy Community Club',E,'Cooking class today. They are making kueh.'],
['ACE The Place CC',E,'The neighbours are having a get-together. Say hi.'],
['Woodlands Stadium',E,'A slow jog round the track, then home for a shower.'],
['Woodlands Swimming Complex',E,'Hot day. Good time for a swim.'],
['Marsiling Primary School',E,'Morning drop-off. Watch for children near the gate.',{hr:7.15}],
['Si Ling Primary School',E,'Somebody forgot their water bottle. Bring it over.'],
['Fuchun Primary School',E,'Morning drop-off. No rush, we left early.',{hr:7.1}],
['Woodlands Primary School',E,'Parents are invited to see the art show.'],
['Admiralty Primary School',E,'Pick up the kids after school. They will be hungry.',{hr:13.5}],
['Evergreen Primary School',E,'It is recess duty day for the parent volunteers.'],
['Woodlands Secondary School',E,'Drop off the band drum. Mind the bumps.'],
['Marsiling Secondary School',E,'Your nephew has a football match after class.',{hr:15.5}],
['Riverside Secondary School',E,'Old classmates are meeting at the school gate.'],
['Hong Tho Temple',E,'Bring some fruit over with your neighbour.'],
['Covenant Evangelical Free Church (Woodlands)',E,'The choir is practising. Drop off the song sheets.'],
['Marsiling Mall Hawker Centre',F,'Breakfast first. Kopi and toast, then we talk.'],
['Kampung Admiralty Hawker Centre',F,'Lunch with the family. Go early to chope a table.'],
['Causeway Point',S,'Need a birthday present. Air-con is a bonus.'],
['888 Plaza',S,'Just a few groceries. You know how that goes.'],
['Vista Point',S,'Haircut time. Uncle knows how you like it.'],
['Marsiling Mall',S,'Mum wants the good vegetables from the market side.'],
['Kampung Admiralty',L,'A building with gardens going up like steps. Go and see.'],
['An-Nur Mosque',L,'Sky-blue walls and a tall minaret you can spot from the road.'],
['Church of St Anthony',L,'A calm corner off Woodlands Avenue 1.'],
['Sri Siva Krishna Temple',L,'Look out for the bright colours on Marsiling Rise.'],
['Marsiling Park',L,'Lake, pavilions and a winding lookout tower.'],
['Dragon Playground',L,'The kids have been asking for this one all week.'],
['Fu Shan Garden',N,'There are dinosaurs in this neighbourhood garden. Really.'],
['Toa Payoh Lorong 8 Market',D,'A classic hawker centre at the other end of the expressway. Go hungry.'],
['Braddell MRT',D,'Your friend missed the last bus. Take the expressway and bring them something to drink.'],
['Muhajirin Mosque',D,'A proper long drive, with a tall roof to look for at the end.'],
['Seu Teck Sean Tong',D,'An old Toa Payoh temple. Windows up, music on, enjoy the road.']];
const X=[
['groceries','Groceries, then lunch',S,'errand',['888 Plaza','Kampung Admiralty Hawker Centre'],'Eggs, rice, something sweet. Then lunch, since we are out anyway.'],
['makan','Tapau for the playground',F,'errand',['Kampung Admiralty Hawker Centre','Dragon Playground'],'Buy lunch to go, then eat beside the dragon.'],
['jog','Jog first, kopi after',F,'errand',['Woodlands Stadium','Marsiling Mall Hawker Centre'],'Two rounds on the track. You will have earned the kaya toast.'],
['kids','Kids’ afternoon',N,'errand',['Evergreen Primary School','Dragon Playground','Fu Shan Garden'],'School, then a dragon, then dinosaurs. Best day ever.',{hr:14}],
['checkup','Grandma’s morning',E,'errand',['Woodlands Polyclinic','Fuchun Primary School'],'Check-up first, then she wants to fetch her grandchild herself.',{hr:11}],
['swim','Pick up a friend for a swim',E,'friend',['Marsiling MRT','Woodlands Swimming Complex'],'Your friend is waiting by the road near the station.'],
['shop','Pick up a friend, then shop',S,'friend',['Admiralty MRT','888 Plaza'],'Two heads are better for choosing presents.'],
['park','Friend and a sunset walk',N,'friend',['Marsiling MRT','Marsiling Park'],'Reach the lake before the sun goes down.',{hr:18.2}],
['own1','Find your own way: Causeway Point',S,'own',['Causeway Point'],'No directions this time. Follow the road signs.'],
['own2','Find your own way: Vista Point',S,'own',['Vista Point'],'Try it from memory. The small map is still there.'],
['own3','Find your own way: Marsiling Park',N,'own',['Marsiling Park'],'Head west and look for the lake.'],
['rain1','Rainy day soup',F,'rain',['Kampung Admiralty Hawker Centre'],'Pouring outside. Perfect weather for something hot.',{w:'storm'}],
['rain2','Umbrella run',E,'rain',['Woodlands MRT'],'They forgot the umbrella again. Leave more space in the wet.',{w:'drizzle'}],
['night1','Late supper',F,'night',['Marsiling Mall Hawker Centre'],'Streets are quiet. Headlights on, windows down.',{hr:22.3}],
['cte1','Over the island at night',D,'night',['Muhajirin Mosque'],'Empty lanes, orange lamps, good music. The best way to see the expressway.',{hr:22.5}],
['cte2','Fetch a friend, bring them north',D,'friend',['Braddell MRT','Kampung Admiralty Hawker Centre'],'Down the CTE and back again. Two expressway drives in one.'],
['cte3','Expressway in the rain',D,'rain',['Seu Teck Sean Tong'],'Slow down, lights on, and leave twice the space.',{w:'drizzle'}],
['night2','Last train home',E,'night',['Admiralty MRT'],'They worked late. A warm car is a nice surprise.',{hr:23.3}]];
export const GROUPS=[E,F,S,L,N,D];
export const TRIPS=[...GO.map(([n,g,why,o])=>({id:'go:'+n,t:n,g,k:'go',p:[n],why,...o})),...X.map(([id,t,g,k,p,why,o])=>({id,t,g,k,p,why,...o}))];
export const KIND={go:'',errand:'Errand',friend:'With a friend',own:'No directions',rain:'Rain',night:'Night'};
// small extras, by how many places are in the passport
export const PAINT=[['Sea teal',0x2f6f86,0],['Pearl',0xb9bcb6,1],['Sunset',0xb4531d,3],['Rain tree',0x2f5a36,6],['Plum',0x5a2b57,10],['Midnight',0x17233f,15],['Kaya gold',0xb58a2a,22]];
export const PLATE=[['LEARN 1',0],['KOPI 1',2],['STEADY 8',5],['LEPAK 1',9],['HUAT 88',14],['MAKAN 5',20]];
export const TOY=[['none','Nothing',0],['duck','Rubber duck',2],['orchid','Orchid',4],['kopi','Kopi cup',8],['turtle','Little turtle',12],['dino','Tiny dinosaur',18]];
// what the guide noticed, how much it costs, and the one thing to practise
export const FAULT={ran:[2,'lights','Stop behind the line on red'],hit:[2,'space','Leave more room around the car'],person:[2,'give','Stop early when somebody is crossing'],wrong:[2,'lane','Keep to the left side of the road'],over:[1,'speed','Ease off a little sooner to stay under the limit'],busin:[1,'lane','Keep out of the bus lane in its hours'],signal:[1,'signal','Signal before you turn, every time'],lights:[1,'see','Headlights on from 7 pm to 7 am'],rainlights:[1,'see','Headlights on when it rains'],brake:[.5,'smooth','Brake earlier and softer'],gap:[.5,'space','Stay three seconds behind the car in front'],left:[.5,'lane','Keep left unless you are overtaking'],kerb:[.5,'lane','Slow down before the bend so the wheels stay on the road'],hump:[.25,'smooth','Slow down before the hump']};
export const GOOD=[['lights','You stopped properly at red lights',e=>e.reds>0],['signal','You signalled your turns',e=>e.turns>0],['speed','You stayed within the speed limits',()=>1],['smooth','Your braking was smooth',()=>1],['space','You kept a safe space around you',()=>1],['lane','You kept to your lane nicely',()=>1]];
