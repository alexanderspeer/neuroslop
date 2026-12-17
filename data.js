import {corticalGuides} from './cortical-guides.js';
import {deepGuides} from './deep-guides.js';
import {splGuides,patternedGuide} from './spl-guides.js';

const response=await fetch('./assets/spl/atlas.json');
if(!response.ok)throw new Error('Unable to load the supplied SPL-PNL atlas');
export const atlas=await response.json();
const functionsResponse=await fetch('./assets/spl/functions.json');
if(!functionsResponse.ok)throw new Error('Unable to load anatomical functions');
const anatomicalFunctions=await functionsResponse.json();
export const groupNames={
  cortex:'Cerebral cortex',deep:'Basal ganglia & limbic',thalamus:'Thalamic nuclei',
  hypothalamus:'Hypothalamus & endocrine',brainstem:'Brainstem',
  cerebellum:'Cerebellum',tracts:'White matter & visual pathways',
  ventricles:'Ventricles & septum',sulci:'Sulcal landmarks','head-neck':'Head, neck & eyes',
};
const corticalMap={
  0:'insula',1:'bankssts',2:'caudalanteriorcingulate',3:'caudalmiddlefrontal',5:'cuneus',
  7:'fusiform',8:'inferiorparietal',9:'inferiortemporal',10:'isthmuscingulate',11:'lateraloccipital',
  12:'lateralorbitofrontal',13:'lingual',15:'middletemporal',16:'parahippocampal',17:'paracentral',
  18:'parsopercularis',19:'parsorbitalis',20:'parstriangularis',21:'pericalcarine',22:'postcentral',
  23:'posteriorcingulate',24:'precentral',25:'precuneus',26:'rostralanteriorcingulate',
  27:'rostralmiddlefrontal',28:'superiorfrontal',29:'superiorparietal',30:'superiortemporal',
  31:'supramarginal',32:'frontalpole',33:'temporalpole',34:'transversetemporal',
};
const deepMap={'thalamus':'thalamus','caudate nucleus':'caudate',putamen:'putamen','globus pallidus pars externa':'pallidum','globus pallidus pars interna':'pallidum',hippocampus:'hippocampus',amygdala:'amygdala','nucleus accumbens':'accumbens','lateral ventricle':'lateral-ventricle','third ventricle':'third-ventricle','fourth ventricle':'fourth-ventricle','corpus callosum':'corpus-callosum','insula':'insula','precentral gyrus':'precentral','postcentral gyrus':'postcentral','caudal part of anterior cingulate gyrus':'caudalanteriorcingulate','posterior part of middle frontal gyrus':'caudalmiddlefrontal','cuneus':'cuneus','fusiform gyrus':'fusiform','inferior parietal lobule':'inferiorparietal','inferior temporal gyrus':'inferiortemporal','isthmus of cingulate gyrus':'isthmuscingulate','lateral occipital gyrus':'lateraloccipital','lingual gyrus':'lingual','middle temporal gyrus':'middletemporal','parahippocampal gyrus':'parahippocampal','paracentral lobule':'paracentral','opercular part of inferior frontal gyrus':'parsopercularis','orbital part of inferior frontal gyrus':'parsorbitalis','triangular part of inferior frontal gyrus':'parstriangularis','visual cortex':'pericalcarine','posterior cingulate gyrus':'posteriorcingulate','precuneus':'precuneus','rostral part of anterior cingulate gyrus':'rostralanteriorcingulate','anterior part of middle frontal gyrus':'rostralmiddlefrontal','superior frontal gyrus':'superiorfrontal','superior parietal lobule':'superiorparietal','superior temporal gyrus':'superiortemporal','supramarginal gyrus':'supramarginal','frontal pole':'frontalpole','temporal pole':'temporalpole','transverse temporal gyrus':'transversetemporal','banks of superior temporal sulcus':'bankssts'};
const titleCase=s=>s.charAt(0).toUpperCase()+s.slice(1);
export const regions=atlas.regions.map(source=>{
  const base=source.sourceName.replace(/\b(left|right)\b[- ]?/gi,'').replace(/\s+/g,' ').trim().toLowerCase();
  let guide,legacyID=null;
  const corticalKey=source.group==='cortex'?corticalMap[source.label%1000]:null;
  if(corticalKey){
    const [title,lobe,view,tagline,description,functions,example,clue]=corticalGuides[corticalKey];
    guide={title,lobe,view,tagline,description,functions,example,clue};
    legacyID=`${source.hemisphere}-${corticalKey}`;
  }else if(deepMap[base]){
    const key=deepMap[base];
    const old=deepGuides[key];
    guide={...old,detail:`Original SPL-PNL surface model. This supplied surface is more anatomically specific than the prior segmentation where subdivisions are named.`};legacyID=`${source.hemisphere}-${key}`;
  }else guide=splGuides[base]||patternedGuide(source,base);
  if(!guide)throw new Error(`Missing educational guide: ${source.sourceName} (${base})`);
  const title=guide.title||titleCase(base);
  const hemisphere=source.hemisphere;
  const name=hemisphere==='midline'?title:`${titleCase(hemisphere)} ${title.charAt(0).toLowerCase()+title.slice(1)}`;
  const type=source.group==='cortex'?'cortex':'structure';
  const detail=guide.detail||`Original SPL-PNL model. ${source.ancestry.length?`Atlas groups: ${source.ancestry.join(' · ')}.`:''} Functions describe network associations rather than exclusive one-region functions.`;
  const study=anatomicalFunctions[source.label];
  if(!study)throw new Error(`Missing anatomical functions for atlas label ${source.label}`);
  return {
    ...source,...guide,color:source.color,group:source.group,type,title,name,hemisphere,
    key:base,guideFamily:guide.guideFamily||base,legacyID,
    lobe:guide.lobe||groupNames[source.group],
    category:`${groupNames[source.group]} · ${titleCase(hemisphere)}`,
    short:guide.functions[0],detail,studyFunctions:study.functions,studyExample:study.example,
    studyEvidence:study.evidence,studySources:study.sources,
    sourceURL:source.source.split('/').map(encodeURIComponent).join('/'),
    clues:[`${hemisphere==='midline'?'Midline anatomy':`${titleCase(hemisphere)} side`}: ${guide.clue.charAt(0).toLowerCase()+guide.clue.slice(1)}`],
    fact:`${title}: ${guide.description}`,
  };
});
export const corticalRegions=regions.filter(r=>r.type==='cortex');
export const legacyIDMap=Object.fromEntries(regions.filter(r=>r.legacyID).map(r=>[r.legacyID,r.id]));
export const counts={
  total:regions.length,cortex:corticalRegions.length,
  internal:regions.filter(r=>r.type!=='cortex'&&r.group!=='head-neck').length,
  external:regions.filter(r=>r.group==='head-neck').length,
};
