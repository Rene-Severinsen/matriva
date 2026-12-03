import assert from "node:assert/strict";
import test from "node:test";
import { presentGuideSection, guideSectionImages } from "../packages/shared/src/guide-presentation.ts";

test("JSONB key ordering cannot put the result check before the instruction",()=>{
  const blocks=presentGuideSection({sectionType:"step",sectionKey:"step_1",content:{check:"Resultatet er noteret.",points:["Se efter ændringer."],instruction:"Gennemgå området."}});
  assert.deepEqual(blocks,[{kind:"label",label:"Sådan gør du",text:"Gennemgå området."},{kind:"bullet",text:"Se efter ændringer."},{kind:"label",label:"Kontrollér",text:"Resultatet er noteret."}]);
});
test("overview has stable readable order and internal workflow fields remain hidden",()=>{
  const blocks=presentGuideSection({sectionType:"overview",sectionKey:"overview",content:{validationStatus:"in_review",taskDefaults:{catalogKey:"internal"},recommendedPeriods:[{label:"Forår"}],difficulty:"Let",estimatedDurationMinutes:20}});
  assert.deepEqual(blocks,[{kind:"label",label:"Forventet tid",text:"20 minutter"},{kind:"label",label:"Sværhedsgrad",text:"Let"},{kind:"label",label:"Anbefalede tidspunkter",text:"Forår"}]);
});
test("the approved wet-room series keeps crack, corners, discoloration and intact result with their instructions",()=>{
  const sections=[{id:"preparation",sectionType:"preparation"},{id:"scan",sectionType:"step"},{id:"corners",sectionType:"step"},{id:"discoloration",sectionType:"step"},{id:"result",sectionType:"completion_check"}];
  const assets=[{id:"intact",placement:"after",position:0},{id:"overview",placement:"cover",position:0},{id:"shower",placement:"inline",position:0},{id:"crack",placement:"step",position:0},{id:"discoloration",placement:"step",position:1}];
  const actual=guideSectionImages(sections,assets);
  assert.deepEqual(actual.get("scan").map(a=>a.id),["crack"]);
  assert.deepEqual(actual.get("corners").map(a=>a.id),["shower"]);
  assert.deepEqual(actual.get("discoloration").map(a=>a.id),["discoloration"]);
  assert.deepEqual(actual.get("result").map(a=>a.id),["intact"]);
  assert.equal([...actual.values()].flat().length,4);
});
