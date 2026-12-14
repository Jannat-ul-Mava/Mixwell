import { useState } from 'react';
import { Icon, Page, TopBar } from '../components/Layout';
import { useStore } from '../store';
import { GLOSSARY } from '../lib/glossary';
import { AmountGuide, AmountPicture } from '../components/AmountPicture';

export function Glossary() {
  const { go, units } = useStore();
  const [open, setOpen] = useState<number>(1);

  return (
    <>
      <TopBar back="reference" title="Glossary" />
      <Page
        narrow
        title="Painters' measuring words"
        footer={<button className="btn" onClick={() => go('calibrate')}>Calibrate to my hand</button>}
      >
        <p className="lead">Tap a word to see what it means and how big it is in Mixwell.</p>
        <div className="stack" style={{ gap: 8 }}>
          <h2>See the sizes</h2>
          <span className="small">Every picture uses the same ruler (small marks are millimetres, long marks are 1 cm), so you can compare them. They are not life-size on your screen. The amounts follow your own calibration.</span>
          <AmountGuide units={units} />
        </div>
        <div>
          {GLOSSARY.map((t, i) => {
            const isOpen = open === i;
            return (
              <div key={t.name} className="acc">
                <button aria-expanded={isOpen} onClick={() => setOpen(isOpen ? -1 : i)}>
                  <span>{t.name}</span>
                  <span style={{ transform: isOpen ? 'rotate(180deg)' : 'none', display: 'inline-flex' }}><Icon name="down" /></span>
                </button>
                {isOpen && (
                  <div className="body">
                    <p>{t.meaning}</p>
                    {t.pictures && (
                      <div className="row wrap" style={{ gap: 10 }}>
                        {t.pictures.map((k) => (
                          <div key={k} style={{ width: 130 }}><AmountPicture kind={k} /></div>
                        ))}
                      </div>
                    )}
                    <div className="inapp"><b>In Mixwell:</b> {t.inApp}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Page>
    </>
  );
}
