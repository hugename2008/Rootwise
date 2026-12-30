import { useMemo, useState } from 'react';
import { Activity, CloudRain, Droplets, Leaf, Menu, Sprout, Sun, Thermometer, Waves, Wifi, X, Zap, Bell, ChevronDown, CircleHelp, Gauge, Settings2, ArrowUpRight } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const history = [
  { time: '6 AM', moisture: 38 }, { time: '8 AM', moisture: 35 },
  { time: '10 AM', moisture: 42 }, { time: '12 PM', moisture: 48 },
  { time: '2 PM', moisture: 51 }, { time: '4 PM', moisture: 47 },
  { time: '6 PM', moisture: 54 }
];

function Metric({ icon: Icon, label, value, unit, note, tone = 'green' }) {
  return <article className="metric-card">
    <div className="metric-top"><span className={`metric-icon ${tone}`}><Icon size={19}/></span><span className="metric-note">{note}</span></div>
    <p className="metric-label">{label}</p><div className="metric-value">{value}<small>{unit}</small></div>
  </article>;
}

export default function App() {
  const [mode, setMode] = useState('Automatic');
  const [pumpOn, setPumpOn] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notice, setNotice] = useState('Demo dashboard · sample sensor readings');
  const [tab, setTab] = useState('Overview');
  const soil = 54;
  const status = useMemo(() => soil < 35 ? 'Needs water' : soil >= 55 ? 'Moisture good' : 'Moisture moderate', [soil]);
  const changeMode = (next) => { setMode(next); setNotice(`Demo mode changed to ${next.toLowerCase()} · hardware is not connected`); };
  const togglePump = () => { setPumpOn(v => !v); setNotice('Demo only · pump command is not sent to hardware'); };

  const nav = ['Overview', 'Field insights', 'Device setup'];
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="brand"><span className="brand-mark"><Sprout size={23}/></span><span>ROOTWISE<small>GROW SMARTER</small></span><button className="close-menu" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={20}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map((item, i) => <button key={item} onClick={() => {setTab(item);setMobileOpen(false)}} className={tab === item ? 'nav-item active' : 'nav-item'}>{i===0?<Gauge size={18}/>:i===1?<Activity size={18}/>:<Settings2 size={18}/>}<span>{item}</span>{i===0&&<span className="nav-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><span className="help-icon"><CircleHelp size={18}/></span><strong>Need a hand?</strong><p>Learn how ROOTWISE helps monitor your field.</p><button onClick={() => setNotice('Connect your sensors to view real field readings.')}>Explore guide <ArrowUpRight size={14}/></button></div><div className="profile"><div className="avatar">RW</div><div><strong>Field workspace</strong><small>Starter dashboard</small></div><ChevronDown size={16}/></div></div>
    </aside>

    <main className="main">
      <header className="topbar"><button className="menu-button" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={21}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{tab}</b></div><div className="top-actions"><span className="connection"><span/> Demo preview</span><button className="icon-button" aria-label="Notifications" onClick={() => setNotice('You are all caught up.') }><Bell size={19}/></button><div className="top-avatar">RW</div></div></header>

      <div className="content">
        <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> SMART FARMING, MADE SIMPLE</div><h1>Good day, <em>grower.</em></h1><p className="subheading">Here’s what’s happening in your field today.</p></div><div className="date-chip"><Sun size={17}/> Field overview <span>•</span> Today</div></section>
        <div className="notice"><span className="notice-dot"/>{notice}<button onClick={() => setNotice('Demo dashboard · sample sensor readings')} aria-label="Dismiss notice"><X size={15}/></button></div>

        <section className="section-heading"><div><h2>Field conditions</h2><p>A quick look at your growing environment</p></div><span className="updated"><span/> SAMPLE DATA</span></section>
        <div className="metrics-grid">
          <Metric icon={Droplets} label="Soil moisture" value="54" unit="%" note="Near target" />
          <Metric icon={Thermometer} label="Temperature" value="28" unit="°C" note="Air temperature" tone="orange"/>
          <Metric icon={Waves} label="Humidity" value="67" unit="%" note="Air humidity" tone="blue"/>
          <Metric icon={CloudRain} label="Rain sensor" value="Dry" unit="" note="No rain detected" tone="slate"/>
        </div>

        <div className="dashboard-grid">
          <section className="panel moisture-panel"><div className="panel-heading"><div><h3>Soil moisture trend</h3><p>Daily moisture readings</p></div><span className="period-pill">Today <ChevronDown size={14}/></span></div><div className="chart-legend"><span/> Soil moisture <b>54%</b></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={history} margin={{top:10,right:4,left:-26,bottom:0}}><defs><linearGradient id="moistureFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6ca77a" stopOpacity={0.28}/><stop offset="95%" stopColor="#6ca77a" stopOpacity={0.015}/></linearGradient></defs><CartesianGrid stroke="#edf0e9" vertical={false}/><XAxis dataKey="time" tickLine={false} axisLine={false} tick={{fill:'#89948a',fontSize:11}} dy={10}/><YAxis domain={[0,80]} tickLine={false} axisLine={false} tick={{fill:'#89948a',fontSize:11}}/><Tooltip contentStyle={{border:'1px solid #e6ebe3',borderRadius:12,fontSize:12}} formatter={(v)=>[`${v}%`,'Moisture']}/><Area type="monotone" dataKey="moisture" stroke="#43865a" strokeWidth={2.5} fill="url(#moistureFill)" /></AreaChart></ResponsiveContainer></div><div className="chart-foot"><span><i className="legend-low"/> Dry threshold <b>35%</b></span><span><i className="legend-good"/> Target <b>55%+</b></span></div></section>

          <section className="panel irrigation-panel"><div className="panel-heading"><div><h3>Irrigation control</h3><p>Water pump overview</p></div><span className="control-icon"><Zap size={17}/></span></div><div className="pump-visual"><div className={`pump-ring ${pumpOn?'running':''}`}><div className="pump-inner"><Droplets size={27}/><strong>{pumpOn?'ON':'OFF'}</strong><small>WATER PUMP</small></div></div></div><div className="pump-state"><span className={pumpOn?'state-on':'state-off'}/><b>{pumpOn?'Pump running':'Pump stopped'}</b></div><div className="mode-control"><span>Control mode</span><div className="segmented"><button className={mode==='Automatic'?'selected':''} onClick={()=>changeMode('Automatic')}>Auto</button><button className={mode==='Manual'?'selected':''} onClick={()=>changeMode('Manual')}>Manual</button></div></div><button className="pump-button" onClick={togglePump} disabled={mode==='Automatic'}>{pumpOn?'Stop pump':'Start pump'}</button><p className="safety-copy">Manual control is a visual demo only. Physical safety interlocks must remain in the Arduino firmware.</p></section>
        </div>

        <section className="bottom-grid"><div className="panel health-panel"><div className="panel-heading"><div><h3>Field status</h3><p>Based on the sample readings above</p></div><span className="status-pill"><span/>{status}</span></div><div className="health-body"><div className="health-score"><Leaf size={22}/><strong>Good</strong><small>Growing conditions</small></div><div className="health-copy"><b>Keep monitoring moisture</b><p>The soil reading is close to the configured target range. Check the field regularly and let the sensor guide irrigation decisions.</p></div></div></div><div className="panel device-panel"><div className="panel-heading"><div><h3>Connected components</h3><p>Project hardware overview</p></div><span className="device-count">07</span></div><div className="device-list"><span><span className="device-symbol"><Activity size={15}/></span>Arduino controller</span><span className="device-demo">Setup required</span><span><span className="device-symbol"><Droplets size={15}/></span>Soil moisture sensor</span><span className="device-demo">Setup required</span><span><span className="device-symbol"><Wifi size={15}/></span>Bluetooth module</span><span className="device-demo">Setup required</span></div></div></section>
        <footer><span>© 2026 ROOTWISE</span><span>Designed for smarter, thoughtful farming <Sprout size={14}/></span></footer>
      </div>
    </main>
  </div>;
}