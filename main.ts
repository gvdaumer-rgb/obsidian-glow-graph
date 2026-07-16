import { App, Plugin, PluginSettingTab, Setting } from "obsidian";

interface GlowGraphSettings {
  enabled: boolean;
  glowIntensity: number;
  glowColor: string;
  enableAnimation: boolean;
}

const DEFAULT_SETTINGS: GlowGraphSettings = {
  enabled: true,
  glowIntensity: 1,
  glowColor: "#6496FF",
  enableAnimation: true,
};

export default class GlowGraphPlugin extends Plugin {
  settings: GlowGraphSettings;

  async onload() {
    await this.loadSettings();

    // Add the ribbon icon
    this.addRibbonIcon("dot-network", "Toggle Glow Graph", () => {
      this.settings.enabled = !this.settings.enabled;
      this.saveSettings();
      this.applyGlowToAllGraphs();
    });

    // Add settings tab
    this.addSettingTab(new GlowGraphSettingTab(this.app, this));

    // Apply glow when plugin loads
    setTimeout(() => {
      this.applyGlowToAllGraphs();
    }, 1000);

    // Watch for workspace changes
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        setTimeout(() => {
          this.applyGlowToAllGraphs();
        }, 500);
      })
    );

    // Periodically update glow (in case graph re-renders)
    this.registerInterval(
      window.setInterval(() => {
        this.applyGlowToAllGraphs();
      }, 2000)
    );
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  private applyGlowToAllGraphs() {
    const graphLeaves = this.app.workspace.getLeavesOfType("graph");
    graphLeaves.forEach((leaf) => {
      this.applyGlowToGraph(leaf.view as any);
    });
  }

  private applyGlowToGraph(view: any) {
    if (!view || !view.renderer) return;

    try {
      const canvas = view.renderer.canvas as HTMLCanvasElement;
      if (!canvas) return;

      if (this.settings.enabled) {
        // Apply glow effect via CSS
        canvas.style.filter = `drop-shadow(0 0 ${10 * this.settings.glowIntensity}px ${this.settings.glowColor}) drop-shadow(0 0 ${20 * this.settings.glowIntensity}px ${this.settings.glowColor})`;
      } else {
        // Remove glow effect
        canvas.style.filter = "none";
      }
    } catch (error) {
      console.error("Error applying glow to graph:", error);
    }
  }
}

class GlowGraphSettingTab extends PluginSettingTab {
  plugin: GlowGraphPlugin;

  constructor(app: App, plugin: GlowGraphPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Glow Graph Settings" });

    new Setting(containerEl)
      .setName("Enable Glow Effect")
      .setDesc("Toggle the glow effect on/off")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enabled).onChange(async (value) => {
          this.plugin.settings.enabled = value;
          await this.plugin.saveSettings();
          this.plugin["applyGlowToAllGraphs"]();
        })
      );

    new Setting(containerEl)
      .setName("Glow Intensity")
      .setDesc("Adjust the brightness and spread of the glow (0.5 - 2)")
      .addSlider((slider) =>
        slider
          .setLimits(0.5, 2, 0.1)
          .setValue(this.plugin.settings.glowIntensity)
          .onChange(async (value) => {
            this.plugin.settings.glowIntensity = value;
            await this.plugin.saveSettings();
            this.plugin["applyGlowToAllGraphs"]();
          })
      );

    new Setting(containerEl)
      .setName("Glow Color")
      .setDesc("Choose the color for glow effect")
      .addColorPicker((colorPicker) =>
        colorPicker.setValue(this.plugin.settings.glowColor).onChange(async (value) => {
          this.plugin.settings.glowColor = value;
          await this.plugin.saveSettings();
          this.plugin["applyGlowToAllGraphs"]();
        })
      );

    new Setting(containerEl)
      .setName("Enable Animation")
      .setDesc("Add pulsing animation effect")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.enableAnimation).onChange(async (value) => {
          this.plugin.settings.enableAnimation = value;
          await this.plugin.saveSettings();
          if (value) {
            this.addAnimationStyles();
          } else {
            this.removeAnimationStyles();
          }
          this.plugin["applyGlowToAllGraphs"]();
        })
      );
  }

  private addAnimationStyles() {
    let styleEl = document.getElementById("glow-graph-animation-styles");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "glow-graph-animation-styles";
      styleEl.textContent = `
        @keyframes glow-pulse {
          0%, 100% { filter: drop-shadow(0 0 10px rgba(100, 150, 255, 0.5)) drop-shadow(0 0 20px rgba(100, 150, 255, 0.3)); }
          50% { filter: drop-shadow(0 0 20px rgba(100, 150, 255, 0.9)) drop-shadow(0 0 40px rgba(100, 150, 255, 0.6)); }
        }
        .canvas-wrapper.glow-animated {
          animation: glow-pulse 2s ease-in-out infinite;
        }
      `;
      document.head.appendChild(styleEl);
    }
  }

  private removeAnimationStyles() {
    const styleEl = document.getElementById("glow-graph-animation-styles");
    if (styleEl) {
      styleEl.remove();
    }
  }
}
