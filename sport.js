// Sports clothes and the lists that outfits are made from.
Object.entries({
shorts_red:["Red shorts","red sports shorts"],shorts_navy:["Navy shorts","navy sports shorts"],shorts_black:["Black shorts","black sports shorts"],shorts_white:["White shorts","white tennis shorts"],shorts_blue:["Blue shorts","blue sports shorts"],
polo_pink:["Pink polo","pink polo shirt"],polo_white:["White polo","white sports polo shirt"],polo_navy:["Navy polo","navy polo shirt"],polo_sky:["Light blue polo","light blue polo shirt"],polo_green:["Green polo","green polo shirt"],polo_coral:["Coral polo","coral polo shirt"],polo_black:["Black polo","black polo shirt"],
joggers_grey:["Grey joggers","grey joggers"],leggings:["Black leggings","black sports leggings"],boots_or:["Football boots","orange football boots"],boots_bl:["Black boots","black football boots"],hike3:["Hiking boots","brown hiking boots"],football:["Football shirt","red football shirt"],bball:["Basketball vest","purple basketball jersey"],fleece:["Black fleece","black fleece jacket"],
tennis:["Tennis racket","tennis racket"],tennis2:["Tennis racket","blue tennis racket"],padel:["Padel racket","padel racket"],padel2:["Padel racket","black padel racket"],trainers_vans:["Black trainers","black canvas trainers"],tank:["Lilac sports top","lilac sports tank top"],tank_white:["White sports top","white sports tank top"],
ziptop:["Purple zip top","purple running zip top"],ziptop_blue:["Blue zip top","blue running zip top"],anorak:["Red rain jacket","red rain jacket"],bra:["Sports bra","black sports bra"],cap:["Blue cap","blue cap"],court:["Court shoes","white court shoes"],run_blue:["Running shoes","blue running shoes"]
}).forEach(([k,[name,q]])=>{GARMENTS[k]={name,src:"img/"+k+".png",shop:"https://www.google.com/search?tbm=shop&q="+encodeURIComponent(q)};});

// layer = over the top. cold: feels 11 or less, mild: 12 to 18, warm: over 18.
const POLOS="polo_white polo_navy polo_sky polo_green polo_black polo_coral",SHORTS="shorts_navy shorts_white shorts_black shorts_blue";
const racket=(extra)=>({layer:"ziptop_blue zip_coat ziptop",top:POLOS+" tee",topW:"tank_white polo_white tank polo_pink polo_sky",bottom:SHORTS,long:"joggers_grey",longW:"leggings joggers_grey",shoes:"court zip_shoes run_blue",extra});
// indoor sports are the same in any weather
const SPORTS={
Padel:{also:["paddle","padle","paddel"],...racket("padel padel2")},
Tennis:{also:[],...racket("tennis tennis2")},
Running:{also:["run","jogging","jog","marathon"],layer:"ziptop_blue anorak ziptop",top:"tee blacktee",topW:"tank_white tank blacktee",bottom:"shorts_black shorts_blue shorts_navy shorts_red",long:"joggers_grey",longW:"leggings joggers_grey",shoes:"run_blue runner",extra:""},
Gym:{also:["workout","fitness","weights","training","crossfit"],indoor:true,top:"blacktee tee",topW:"bra tank tank_white blacktee",bottom:SHORTS+" joggers_grey",bottomW:"leggings shorts_black joggers_grey",shoes:"run_blue runner zip_shoes",extra:""},
Football:{also:["soccer","futsal"],layer:"ziptop_blue hoodie",top:"football blacktee tee",bottom:"shorts_white shorts_red shorts_black shorts_navy",long:"joggers_grey",shoes:"boots_or boots_bl",extra:""},
Basketball:{also:[],indoor:true,top:"bball tee blacktee",bottom:"shorts_black shorts_white shorts_navy",shoes:"zip_shoes trainers_vans",extra:""},
Yoga:{also:["pilates","stretching"],indoor:true,top:"tee blacktee",topW:"tank bra tank_white",bottom:"joggers_grey shorts_black",bottomW:"leggings joggers_grey",shoes:"",extra:""},
Hiking:{also:["hike","trekking","trek"],layer:"anorak fleece zip_coat",top:"sweat blacktee tee hoodie",bottom:"shorts_navy joggers_grey shorts_black",long:"joggers_grey joggers",longW:"leggings joggers_grey",shoes:"hike3",extra:"cap",cold:"check_hat"},
Walking:{also:["walk"],layer:"fleece anorak zip_coat",top:"hoodie tee sweat",bottom:"joggers_grey shorts_navy",long:"joggers_grey joggers",longW:"leggings joggers_grey",shoes:"run_blue zip_shoes runner",extra:""},
Golf:{also:["golfing"],layer:"ziptop_blue fleece",top:POLOS,topW:"polo_pink polo_white polo_sky",bottom:"shorts_navy greytr shorts_white",long:"greytr",shoes:"court white",extra:"cap",cold:""},
Badminton:{also:[],...racket(""),indoor:true,layer:""},
Squash:{also:[],...racket(""),indoor:true,layer:""},
Pickleball:{also:[],...racket("")}
};
