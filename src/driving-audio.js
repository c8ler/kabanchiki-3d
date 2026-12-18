import {BufferedMusic,gameScore} from './music-player.js?v=222';

const motif=[196,0,220,247,294,0,247,220,196,0,175,196,220,247,220,0];
const radio=gameScore({
 tempo:129,cutoff:1550,
 lead:[...motif,...motif.map(note=>note&&note*1.125),...motif,...motif.map(note=>note&&note*1.5)],
 bass:[98,98,110,110,87,87,110,123],pulse:[294,330,392,440],pad:[98,147,196]
});

export class DrivingAudio{
 constructor(runtime){
  this.runtime=runtime;
  const context=runtime.audio??=new (window.AudioContext||window.webkitAudioContext)();
  this.context=context;
  this.music=runtime.musicPlayer??=new BufferedMusic(context,runtime.audioBus('music'));
  const engine=context.createOscillator(),filter=context.createBiquadFilter(),motor=context.createGain();
  engine.type='sawtooth';engine.frequency.value=43;
  filter.type='lowpass';filter.frequency.value=240;
  motor.gain.value=0;
  engine.connect(filter).connect(motor).connect(runtime.audioBus('effects'));
  engine.start();
  const road=context.createBufferSource(),roadFilter=context.createBiquadFilter(),tires=context.createGain();
  road.buffer=runtime.soundscape.noiseBuffer;road.loop=true;
  roadFilter.type='bandpass';roadFilter.frequency.value=520;tires.gain.value=0;
  road.connect(roadFilter).connect(tires).connect(runtime.audioBus('effects'));
  road.start();
  Object.assign(this,{engine,filter,motor,road,roadFilter,tires});
  runtime.soundscape.update({active:false,sfx:runtime.sfxEnabled,music:runtime.musicEnabled});
  if(!document.hidden)context.resume().catch(()=>{});
 }
 update(speed,pedal,steer,loose,brake){
  const {runtime,context}=this;
  const now=context.currentTime,audible=runtime.sfxEnabled&&!document.hidden;
  if(runtime.musicEnabled&&!document.hidden&&this.music.key!=='driving')this.music.play('driving',radio);
  const rpm=Math.abs(speed)/4.8+Math.abs(pedal)*.65;
  this.engine.frequency.setTargetAtTime(42+rpm*12,now,.075);
  this.filter.frequency.setTargetAtTime(240+rpm*62,now,.085);
  this.motor.gain.setTargetAtTime(audible?.025+Math.abs(pedal)*.018:0,now,.07);
  this.roadFilter.frequency.setTargetAtTime(brake?1250:loose?460:760,now,.1);
  this.tires.gain.setTargetAtTime(audible?Math.min(.06,Math.abs(speed)*(.0012+(brake?.003:Math.abs(steer)*.0008))):0,now,.08);
 }
 bump(speed){
  if(!this.runtime.sfxEnabled||speed<2||this.context.currentTime<(this.nextBump??0))return;
  this.nextBump=this.context.currentTime+.24;
  this.runtime.soundscape.noise(.18,Math.min(.05,.013+speed*.002),240);
 }
 stop(){
  this.music.stop();
  for(const source of [this.engine,this.road]){source.stop();source.disconnect();}
  for(const node of [this.filter,this.motor,this.roadFilter,this.tires])node.disconnect();
 }
}
