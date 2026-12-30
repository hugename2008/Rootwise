import React, { useMemo, useState, useRef } from 'react';
import { Activity, CloudRain, Droplets, Leaf, Menu, Sprout, Sun, Thermometer, Waves, Wifi, X, Zap, Bell, ChevronDown, CircleHelp, Gauge, Settings2, ArrowUpRight } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

function Metric({ icon: Icon, label, value, unit, note, tone = 'green' }) {
  return <article className="metric-card">
    <div className="metric-top"><span className={`metric-icon ${tone}`}><Icon size={19}/></span><span className="metric-note">{note}</span></div>
    <p className="metric-label">{label}</p><div className="metric-value">{value}<small>{unit}</small></div>
  </article>;
}

export default function App() {
  const [history, setHistory] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notice, setNotice] = useState('Connect your Arduino over USB to display live readings.');
  const [serialState, setSerialState] = useState('Disconnected');
  const [liveData, setLiveData] = useState({ soil: null, temperature: null, humidity: null, rain: null, plant: null, pump: null });
  const readerRef = useRef(null);
  const portRef = useRef(null);
  const [lastUpdate, setLastUpdate] = useState('');
  const connectSerial = async () => {
    if (!navigator.serial) { setNotice('Use Chrome or Edge on your laptop for USB serial access.'); return; }
    try {
      setSerialState('Connecting…');
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });
      portRef.current = port;
      setSerialState('Connected');
      setNotice('Arduino connected. Reading live sensor data.');
      const reader = port.readable.getReader();
      readerRef.current = reader;
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const result = await reader.read();
        if (result.done) break;
        buffer += decoder.decode(result.value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.replace(/^\s*\d{2}:\d{2}:\d{2}\.\d+\s*->\s*/, '').trim();
          const soilMatch = line.match(/^Soil(?:\s+moisture)?\s*:\s*(-?\d+(?:\.\d+)?)\s*%?/i);
          const t = line.match(/^Temperature:\s*(-?\d+(?:\.\d+)?)/i);
          const h = line.match(/^Humidity:\s*(-?\d+(?:\.\d+)?)/i);
          const r = line.match(/^Rain:\s*(.+)$/i);
          const plantMatch = line.match(/^Plant:\s*(.+)$/i);
          const pumpMatch = line.match(/^Pump:\s*(.+)$/i);
          if (soilMatch || t || h || r || plantMatch || pumpMatch) {
            const soilValue = soilMatch ? Number(soilMatch[1]) : null;
            setLiveData(prev => ({ ...prev, ...(soilMatch ? { soil: soilValue } : {}), ...(t ? { temperature: Number(t[1]) } : {}), ...(h ? { humidity: Number(h[1]) } : {}), ...(r ? { rain: r[1].trim() } : {}), ...(plantMatch ? { plant: plantMatch[1].trim() } : {}), ...(pumpMatch ? { pump: pumpMatch[1].trim() } : {}) }));
            if (soilMatch && Number.isFinite(soilValue)) setHistory(prev => [...prev.slice(-11), { time: new Date().toLocaleTimeString(), moisture: soilValue }]);
            setLastUpdate(new Date().toLocaleTimeString());
          }
        }
      }
      setSerialState('Disconnected');
      setNotice('Arduino serial stream ended. Reconnect to resume live readings.');
    } catch (error) {
      setSerialState('Disconnected');
      if (error?.name !== 'NotFoundError') setNotice('Could not open serial port. Close Arduino Serial Monitor and check the USB connection, then retry.');
    }
  };
  const disconnectSerial = async () => {
    try {
      if (readerRef.current) { await readerRef.current.cancel(); readerRef.current.releaseLock(); readerRef.current = null; }
      if (portRef.current) { await portRef.current.close(); portRef.current = null; }
    } catch {}
    setSerialState('Disconnected');
    setNotice('Arduino disconnected.');
  };

  const [tab, setTab] = useState('Overview');
  const soil = liveData.soil;
  const status = useMemo(() => soil === null ? 'Awaiting soil data' : soil < 35 ? 'Needs water' : soil >= 55 ? 'Moisture good' : 'Moisture moderate', [soil]);

  const cropAdvice = useMemo(() => {
    const { soil, temperature, humidity, rain } = liveData;
    const missing = [soil === null && "soil moisture", temperature === null && "temperature", humidity === null && "humidity", rain === null && "rain status"].filter(Boolean);
    if (missing.length) return { ready: false, missing, title: "More field data needed", summary: "Connect the Arduino and wait for all four readings before generating condition-based crop candidates.", crops: [] };
    const temp = temperature;
    const moisture = soil;
    const raining = /detected|rain/i.test(rain) && !/no rain|not detected/i.test(rain);
    let crops = [];
    if (temp >= 27 && temp <= 38 && moisture < 35) {
      crops = [
        { name: "Pearl millet", reason: "A relatively drought-tolerant millet candidate for warm, dry conditions." },
        { name: "Sorghum", reason: "A warm-season cereal that can tolerate lower soil moisture once established." },
        { name: "Cowpea", reason: "A pulse candidate known for adapting to warm conditions and periods of limited moisture." }
      ];
    } else if (temp >= 20 && temp <= 34 && moisture >= 35 && moisture < 55) {
      crops = [
        { name: "Groundnut", reason: "A warm-season legume candidate; well-drained soil is important." },
        { name: "Black gram", reason: "A short-duration pulse candidate for suitable warm-season conditions." },
        { name: "Green gram", reason: "A short-duration pulse candidate; avoid waterlogging." }
      ];
    } else if (temp >= 22 && temp <= 34 && moisture >= 55) {
      crops = [
        { name: "Vegetable crops", reason: "Some warm-season vegetables may suit moist but well-drained beds; choose by local season." },
        { name: "Banana", reason: "A moisture-demanding perennial candidate only where soil drainage and water supply are suitable." },
        { name: "Rice", reason: "Consider only if local season, field type and reliable water availability support paddy cultivation." }
      ];
    } else {
      crops = [
        { name: "Pearl millet", reason: "A candidate to assess for warm or relatively dry conditions." },
        { name: "Green gram", reason: "A short-duration pulse option to assess against local season and soil." },
        { name: "Groundnut", reason: "A candidate where soil is well-drained and local planting conditions are suitable." }
      ];
    }
    return { ready: true, missing: [], crops, raining, moisture, temp, humidity };
  }, [liveData]);

  const nav = ['Overview', 'Field insights', 'Device setup'];
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="brand"><span className="brand-mark"><Sprout size={23}/></span><span>ROOTWISE<small>GROW SMARTER</small></span><button className="close-menu" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={20}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map((item, i) => <button key={item} onClick={() => {setTab(item);setMobileOpen(false)}} className={tab === item ? 'nav-item active' : 'nav-item'}>{i===0?<Gauge size={18}/>:i===1?<Activity size={18}/>:<Settings2 size={18}/>}<span>{item}</span>{i===0&&<span className="nav-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><span className="help-icon"><CircleHelp size={18}/></span><strong>Need a hand?</strong><p>Learn how ROOTWISE helps monitor your field.</p><button onClick={() => setNotice('Connect your sensors to view real field readings.')}>Explore guide <ArrowUpRight size={14}/></button></div><div className="profile"><div className="avatar">RW</div><div><strong>Field workspace</strong><small>Starter dashboard</small></div><ChevronDown size={16}/></div></div>
    </aside>

    <main className="main">
      <header className="topbar"><button className="menu-button" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={21}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{tab}</b></div><div className="top-actions"><span className="connection"><span/> {serialState}</span><button className="serial-button" onClick={serialState === "Connected" ? disconnectSerial : connectSerial}>{serialState === "Connected" ? "Disconnect USB" : "Connect Arduino"}</button><button className="icon-button" aria-label="Notifications" onClick={() => setNotice('You are all caught up.') }><Bell size={19}/></button><div className="top-avatar">RW</div></div></header>

      <div className="content">
        {tab === 'Overview' ? <>
        <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> SMART FARMING, MADE SIMPLE</div><h1>Good day, <em>grower.</em></h1><p className="subheading">Here’s what’s happening in your field today.</p></div><div className="date-chip"><Sun size={17}/> Field overview <span>•</span> Today</div></section>
        <div className="notice"><span className="notice-dot"/>{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notice"><X size={15}/></button></div>

        <section className="section-heading"><div><h2>Field conditions</h2><p>A quick look at your growing environment</p></div><span className="updated"><span/> {serialState === "Connected" ? "LIVE USB DATA" : "WAITING FOR USB"}</span></section>
        <div className="metrics-grid">
          <Metric icon={Droplets} label="Soil moisture" value={soil === null ? "—" : soil.toFixed(0)} unit={soil === null ? "" : "%"} note={soil === null ? "Waiting for data" : "Live Arduino"} />
          <Metric icon={Thermometer} label="Temperature" value={liveData.temperature === null ? "—" : liveData.temperature.toFixed(1)} unit="°C" note={liveData.temperature === null ? "Waiting for data" : "Live Arduino"} tone="orange"/>
          <Metric icon={Waves} label="Humidity" value={liveData.humidity === null ? "—" : liveData.humidity.toFixed(0)} unit="%" note={liveData.humidity === null ? "Waiting for data" : "Live Arduino"} tone="blue"/>
          <Metric icon={CloudRain} label="Rain sensor" value={liveData.rain === null ? "—" : liveData.rain} unit="" note={liveData.rain === null ? "Waiting for data" : "Live Arduino"} tone="slate"/>
        </div>

        <div className="dashboard-grid">
          <section className="panel moisture-panel"><div className="panel-heading"><div><h3>Soil moisture trend</h3><p>Daily moisture readings</p></div><span className="period-pill">Today <ChevronDown size={14}/></span></div><div className="chart-legend"><span/> Live soil moisture <b>{soil === null ? "—" : `${soil.toFixed(0)}%`}</b></div><div className="chart">{history.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={history} margin={{top:10,right:4,left:-26,bottom:0}}><defs><linearGradient id="moistureFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6ca77a" stopOpacity={0.28}/><stop offset="95%" stopColor="#6ca77a" stopOpacity={0.015}/></linearGradient></defs><CartesianGrid stroke="#edf0e9" vertical={false}/><XAxis dataKey="time" tickLine={false} axisLine={false} tick={{fill:'#89948a',fontSize:11}} dy={10}/><YAxis domain={[0,100]} tickLine={false} axisLine={false} tick={{fill:'#89948a',fontSize:11}}/><Tooltip contentStyle={{border:'1px solid #e6ebe3',borderRadius:12,fontSize:12}} formatter={(v)=>[`${v}%`,'Moisture']}/><Area type="monotone" dataKey="moisture" stroke="#43865a" strokeWidth={2.5} fill="url(#moistureFill)" /></AreaChart></ResponsiveContainer> : <div className="empty-chart">Waiting for live soil-moisture readings from Arduino.</div>}</div><div className="chart-foot"><span><i className="legend-low"/> Dry threshold <b>35%</b></span><span><i className="legend-good"/> Target <b>55%+</b></span></div></section>

          <section className="panel irrigation-panel"><div className="panel-heading"><div><h3>Irrigation status</h3><p>Arduino-reported water pump state</p></div><span className="control-icon"><Zap size={17}/></span></div><div className="pump-visual"><div className={`pump-ring ${/^on|running|active/i.test(liveData.pump || '')?'running':''}`}><div className="pump-inner"><Droplets size={27}/><strong>{liveData.pump ? liveData.pump.toUpperCase() : '—'}</strong><small>WATER PUMP</small></div></div></div><div className="pump-state"><span className={/^on|running|active/i.test(liveData.pump || '')?'state-on':'state-off'}/><b>{liveData.pump ? `Arduino: ${liveData.pump}` : 'Waiting for pump status'}</b></div><div className="mode-control"><span>Plant status</span><b>{liveData.plant || 'Waiting for Arduino data'}</b></div><p className="safety-copy">Pump status is read from the Arduino. Irrigation decisions remain managed by the tested Arduino firmware.</p></section>
        </div>

        <section className="bottom-grid"><div className="panel health-panel"><div className="panel-heading"><div><h3>Field status</h3><p>Based on live Arduino readings</p></div><span className="status-pill"><span/>{status}</span></div><div className="health-body"><div className="health-score"><Leaf size={22}/><strong>{liveData.plant || status}</strong><small>Arduino field status</small></div><div className="health-copy"><b>Keep monitoring moisture</b><p>{soil === null ? "Waiting for a live soil-moisture reading from Arduino." : `Current soil moisture is ${soil.toFixed(0)}%. ${status}.`}</p></div></div></div><div className="panel device-panel"><div className="panel-heading"><div><h3>Connected components</h3><p>Project hardware overview</p></div><span className="device-count">09</span></div><div className="device-list">
          <span><span className="device-symbol"><Activity size={15}/></span>Arduino controller</span><span className="device-demo">{serialState === "Connected" ? "USB connected" : "Disconnected"}</span>
          <span><span className="device-symbol"><Droplets size={15}/></span>Capacitive soil sensor</span><span className="device-demo">{liveData.soil === null ? "Waiting" : "Live data"}</span>
          <span><span className="device-symbol"><Thermometer size={15}/></span>DHT11 climate sensor</span><span className="device-demo">{liveData.temperature === null || liveData.humidity === null ? "Waiting" : "Live data"}</span>
          <span><span className="device-symbol"><CloudRain size={15}/></span>HW-308 rain sensor</span><span className="device-demo">{liveData.rain === null ? "Waiting" : "Live data"}</span>
          <span><span className="device-symbol"><Wifi size={15}/></span>HC-05 Bluetooth module</span><span className="device-demo">Not used by USB link</span>
          <span><span className="device-symbol"><Zap size={15}/></span>Relay and water pump</span><span className="device-demo">{liveData.pump === null ? "Status waiting" : "Arduino status"}</span>
          <span><span className="device-symbol"><Sun size={15}/></span>LCD, LED and buzzer</span><span className="device-demo">Arduino controlled</span>
        </div></div></section>
        <footer><span>© 2026 ROOTWISE</span><span>Designed for smarter, thoughtful farming <Sprout size={14}/></span></footer>
        </> : tab === 'Field insights' ? <>
          <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> LIVE FIELD DATA</div><h1>Field <em>insights.</em></h1><p className="subheading">Sensor readings and plant-condition information reported by your Arduino.</p></div><span className="updated"><span/>{serialState === "Connected" ? "LIVE USB DATA" : "WAITING FOR USB"}</span></section>
          <div className="notice"><span className="notice-dot"/>{serialState === "Connected" ? "Live readings are arriving from your Arduino." : "Connect your Arduino to populate field insights."}</div>
          <section className="section-heading"><div><h2>Current sensor readings</h2><p>Values are shown only when received from the hardware.</p></div><span className="metric-note">{lastUpdate ? "Updated " + lastUpdate : "No readings received yet"}</span></section>
          <div className="metrics-grid">
            <Metric icon={Droplets} label="Soil moisture" value={soil === null ? "—" : soil.toFixed(0)} unit={soil === null ? "" : "%"} note={soil === null ? "No data" : "Live Arduino"}/>
            <Metric icon={Thermometer} label="Temperature" value={liveData.temperature === null ? "—" : liveData.temperature.toFixed(1)} unit="°C" note={liveData.temperature === null ? "No data" : "Live Arduino"} tone="orange"/>
            <Metric icon={Waves} label="Humidity" value={liveData.humidity === null ? "—" : liveData.humidity.toFixed(0)} unit="%" note={liveData.humidity === null ? "No data" : "Live Arduino"} tone="blue"/>
            <Metric icon={CloudRain} label="Rain sensor" value={liveData.rain || "—"} unit="" note={liveData.rain === null ? "No data" : "Live Arduino"} tone="slate"/>
          </div>
          <section className="panel crop-recommendations">
            <div className="panel-heading"><div><h3>Crop recommendations</h3><p>Preliminary candidates based on current field sensor conditions</p></div><span className="status-pill"><span/>{cropAdvice.ready ? "Sensor-based" : "Awaiting data"}</span></div>
            {!cropAdvice.ready ? <div className="empty-chart">Recommendations will appear after these live readings arrive: {cropAdvice.missing.join(", ")}. Crop selection also needs local season, soil type and soil pH.</div> : <>
              <div className="crop-assessment"><b>Current field assessment</b><p>{cropAdvice.temp.toFixed(1)}°C temperature, {cropAdvice.humidity.toFixed(0)}% humidity and {cropAdvice.moisture.toFixed(0)}% soil moisture. {cropAdvice.raining ? "Rain is currently detected; the Arduino rain interlock should keep irrigation off." : "The rain sensor reports no current rain; this is not a rainfall forecast."}</p></div>
              <div className="device-list">{cropAdvice.crops.map((crop, index) => <React.Fragment key={crop.name}><span><span className="device-symbol"><Sprout size={15}/></span><b>{index + 1}. {crop.name}</b></span><span className="device-demo">Candidate</span><span style={{gridColumn:"1 / -1",padding:"0 0 12px 35px",color:"var(--muted)",fontSize:13}}>{crop.reason}</span></React.Fragment>)}</div>
              <div className="crop-note"><b>How to use these suggestions</b><p>These are preliminary candidates generated from temperature and soil-moisture bands. Humidity and rain are shown as field context, not as a validated crop model. Confirm local season, soil texture, pH, drainage, water availability and variety with a local agricultural expert before planting.</p></div>
            </>}
          </section>
          <div className="dashboard-grid">
            <section className="panel moisture-panel"><div className="panel-heading"><div><h3>Live soil-moisture history</h3><p>Recent readings received during this session</p></div><span className="period-pill">Live session</span></div><div className="chart-legend"><span/> Soil moisture <b>{soil === null ? "—" : soil + "%"}</b></div><div className="chart">{history.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={history} margin={{top:10,right:4,left:-26,bottom:0}}><CartesianGrid stroke="#edf0e9" vertical={false}/><XAxis dataKey="time" tickLine={false} axisLine={false} tick={{fill:'#89948a',fontSize:11}}/><YAxis domain={[0,100]} tickLine={false} axisLine={false} tick={{fill:'#89948a',fontSize:11}}/><Tooltip formatter={(v)=>[v + "%","Moisture"]}/><Area type="monotone" dataKey="moisture" stroke="#43865a" strokeWidth={2.5} fill="#dcebdd"/></AreaChart></ResponsiveContainer> : <div className="empty-chart">No soil readings received yet. Check the soil sensor connection and Arduino serial output.</div>}</div><div className="chart-foot"><span><i className="legend-low"/> Dry threshold <b>35%</b></span><span><i className="legend-good"/> Target <b>55%+</b></span></div></section>
            <section className="panel health-panel"><div className="panel-heading"><div><h3>Plant condition</h3><p>Arduino's current status message</p></div><span className="status-pill"><span/>{liveData.plant ? "Received" : "Awaiting data"}</span></div><div className="health-body"><div className="health-score"><Leaf size={22}/><strong>{liveData.plant || "—"}</strong><small>Plant status</small></div><div className="health-copy"><b>Rain protection</b><p>{liveData.rain || "Rain status not received yet."}</p><b>Last update</b><p>{lastUpdate || "No serial data received."}</p></div></div><div className="mode-control"><span>Water pump status</span><b>{liveData.pump || "Not reported"}</b></div></section>
          </div>
        </> : <>
          <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> HARDWARE & CONNECTIONS</div><h1>Device <em>setup.</em></h1><p className="subheading">Manage the USB connection and review the ROOTWISE hardware configuration.</p></div><span className="updated"><span/>{serialState.toUpperCase()}</span></section>
          <div className="panel device-setup-card"><div className="panel-heading"><div><h3>Arduino USB connection</h3><p>Connect the Arduino Uno to this laptop using a USB cable.</p></div><span className="control-icon"><Wifi size={18}/></span></div><div className="connection-setup-status"><div className="connection-setup-icon"><Activity size={24}/></div><div><strong>{serialState}</strong><p>{serialState === "Connected" ? "The browser is reading the Arduino serial stream at 9600 baud." : "No active USB serial connection. Connect the board to begin receiving live readings."}</p></div><button className="serial-button" onClick={serialState === "Connected" ? disconnectSerial : connectSerial}>{serialState === "Connected" ? "Disconnect Arduino" : "Connect Arduino"}</button></div><div className="device-setup-facts"><div><small>Serial baud rate</small><b>9600</b></div><div><small>Connection type</small><b>USB Serial</b></div><div><small>Last received data</small><b>{lastUpdate || "Not yet received"}</b></div></div></div>
          <section className="panel device-panel device-setup-list"><div className="panel-heading"><div><h3>Hardware configuration</h3><p>Components and pin assignments from the ROOTWISE Arduino firmware.</p></div><span className="device-count">09</span></div><div className="device-list">
            <span><span className="device-symbol"><Activity size={15}/></span>Arduino Uno compatible board</span><span className="device-demo">USB / Serial 9600</span>
            <span><span className="device-symbol"><Droplets size={15}/></span>Capacitive soil-moisture sensor</span><span className="device-demo">Analog A0</span>
            <span><span className="device-symbol"><Thermometer size={15}/></span>DHT11 temperature / humidity</span><span className="device-demo">Digital D13</span>
            <span><span className="device-symbol"><CloudRain size={15}/></span>HW-308 rain sensor</span><span className="device-demo">Analog A1</span>
            <span><span className="device-symbol"><Zap size={15}/></span>Relay module / water pump</span><span className="device-demo">Digital D6</span>
            <span><span className="device-symbol"><Sun size={15}/></span>LED and buzzer</span><span className="device-demo">D5 / D4</span>
            <span><span className="device-symbol"><Wifi size={15}/></span>HC-05 Bluetooth module</span><span className="device-demo">D10 / D11 · 9600</span>
            <span><span className="device-symbol"><Gauge size={15}/></span>I2C LCD 16×2</span><span className="device-demo">Address 0x27</span>
          </div></section>
          <section className="panel"><div className="panel-heading"><div><h3>Connection checklist</h3><p>Before connecting from the browser</p></div></div><div className="setup-checklist"><p>1. Close Arduino IDE Serial Monitor so it releases the COM port.</p><p>2. Use Brave on your laptop and open the ROOTWISE site over HTTPS.</p><p>3. Select the Arduino COM port in the browser permission dialog.</p><p>4. Keep the serial speed at 9600 baud, matching the firmware.</p></div></section>
        </>}
      </div>
    </main>
  </div>;
}