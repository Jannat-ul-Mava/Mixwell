import { useState } from 'react';
import { StoreProvider, useStore } from './store';
import { Splash } from './components/Splash';
import { KeyDialog } from './components/KeyDialog';
import { Reference } from './pages/Reference';
import { Paints } from './pages/Paints';
import { Canvas } from './pages/Canvas';
import { Medium } from './pages/Medium';
import { Palette } from './pages/Palette';
import { Recipe } from './pages/Recipe';
import { Calibrate } from './pages/Calibrate';
import { Glossary } from './pages/Glossary';
import { Wheel } from './pages/Wheel';

function Screens() {
  const { screen, persistError, keyDialogOpen } = useStore();
  return (
    <div className="app">
      {persistError && (
        <div className="warn" role="status" style={{ margin: '8px 12px 0' }}>
          Your browser is blocking saved settings, so your paints and canvas size will reset when you close this page.
        </div>
      )}
      {screen === 'reference' && <Reference />}
      {screen === 'paints' && <Paints />}
      {screen === 'canvas' && <Canvas />}
      {screen === 'medium' && <Medium />}
      {screen === 'palette' && <Palette />}
      {screen === 'recipe' && <Recipe />}
      {screen === 'calibrate' && <Calibrate />}
      {screen === 'glossary' && <Glossary />}
      {screen === 'wheel' && <Wheel />}
      {keyDialogOpen && <KeyDialog />}
    </div>
  );
}

export default function App() {
  const [welcome, setWelcome] = useState(true);
  return (
    <StoreProvider>
      {welcome ? <Splash onDone={() => setWelcome(false)} /> : <Screens />}
    </StoreProvider>
  );
}
