import Closing from "./components/Closing";
import Navbar from "./components/Navbar";
import Story from "./components/Story";

const App = () => (
  // overflow-x-clip, not hidden: hidden would create a scroll container and stop the stage from sticking.
  <div id="top" className="overflow-x-clip font-sans text-stone-300 antialiased">
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-stone-900"
    >
      Skip to main content
    </a>
    <Navbar />
    <main id="main" tabIndex={-1} className="outline-none">
      <Story />
      <Closing />
    </main>
  </div>
);

export default App;
