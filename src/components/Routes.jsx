import { routes } from '../data/trip'
import Icon from './Icon'

export default function Routes() {
  return (
    <div className="view">
      <div className="panel">
        <div className="panel-head">
          <div>
            <h3>Rute & transportasi</h3>
            <p className="muted small">
              Kereta untuk dari/ke bandara dan antarkota, mobil untuk semua perpindahan di dalam kota.
            </p>
          </div>
          <span className="badge-soft">
            <Icon name="train" size={14} /> 9 segmen
          </span>
        </div>

        <div className="route-list">
          {routes.map((r) => (
            <div className="route" key={r.id}>
              <div className="route-num">{r.no}</div>
              <div className="route-body">
                <div className="route-top">
                  <span className="route-mode">
                    <Icon name={r.icon} size={14} /> {r.mode}
                  </span>
                  <span className="chip">
                    <Icon name="clock" size={12} /> {r.duration}
                  </span>
                  <span className="chip chip-money">
                    <Icon name="wallet" size={12} /> {r.cost}
                  </span>
                </div>
                <h4>
                  {r.from} <Icon name="arrow" size={13} className="arrow-sep" /> {r.to}
                </h4>
                <p className="small">{r.detail}</p>
                <p className="tip small">
                  <Icon name="info" size={13} /> {r.tip}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>Urutan kota</h3>
        </div>
        <div className="city-line">
          <span className="city-stop">Shenzhen</span>
          <span className="city-arrow">G · ¥74,5</span>
          <span className="city-stop">Guangzhou</span>
          <span className="city-arrow">day trip</span>
          <span className="city-stop">Foshan</span>
          <span className="city-arrow">C/D · ¥80</span>
          <span className="city-stop">Zhuhai</span>
          <span className="city-arrow">C · ¥20</span>
          <span className="city-stop">Zhongshan</span>
          <span className="city-arrow">PP</span>
          <span className="city-stop">Zhuhai</span>
        </div>
        <p className="muted small" style={{ marginTop: 12 }}>
          Pulang dari Zhuhai: ke Shenzhen ±2 j 30 mnt lewat mobil, atau kereta 珠海 → 广州南 → 深圳北 ±3 j.
          Isi jam penerbangan di tab Info supaya rute bandara bisa dipastikan.
        </p>
      </div>
    </div>
  )
}