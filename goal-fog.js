'use strict';
let homeFogStart=-Infinity;
function homeFogActive(){return signatureGoalActive()&&performance.now()-homeFogStart<2600}
const fogGoal=scoreGoal;
scoreGoal=function(side){homeFogStart=performance.now();fogGoal(side)};
const fogNew=newMatch;newMatch=function(){homeFogStart=-Infinity;fogNew()};
