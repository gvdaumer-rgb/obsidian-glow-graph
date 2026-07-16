import { App, Plugin, PluginSettingTab, Setting } from "obsidian";

interface GlowGraphSettings {
  enabled: boolean;
  glowIntensity: number;
  glowColor: string;
}

const DEFAULT_SETTINGS: GlowGraphSettings = {
  enabled: true,
  glowIntensity: 1,
  glowColor: "#6496FF",
};

export default class GlowGraphPlugin extends Plugin {
  settings: GlowGraphSettings;

  async onload() {
    await this.loadSettings();

    // Inject CSS styles
    this.injectStyles();

    // Add the ribbon icon
    this.addRibbonIcon("dot-network", "Toggle Glow Graph", () => {
      this.settings.enabled = !this.settings.enabled;
      this.saveSettings();
      this.updateGlowState();
    });

    // Add settings tab
    this.addSettingTab(new GlowGraphSettingTab(this.app, this));

    // Apply glow on load
    this.updateGlowState();

    // Watch for workspace changes
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        setTimeout(() => {
          this.updateGlowState();
        }, 500);
      })
    );

    // Periodically check and update
    this.registerInterval(
      window.setInterval(() => {
        this.updateGlowState();
      }, 1000)
    );
  }

  private injectStyles() {
    const styleId = "glow-graph-styles";
    let styleEl = document.getElementById(styleId);
    
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    styleEl.textContent = `
      .glow-graph-enabled canvas {
        filter: drop-shadow(0 0 10px rgba(100, 150, 255, 0.6)) 
                drop-shadow(0 0 20px rgba(100, 150, 255, 0.4)) !important;
      }
      
      .glow-graph-enabled .canvas-wrapper {
        filter: drop-shadow(0 0 10px rgba(100, 150, 255, 0.6)) 
                drop-shadow(0 0 20px rgba(100, 150, 255, 0.4)) !important;
      }
    `;
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  private updateGlowState() {
    const graphLeaves = this.app.workspace.getLeavesOfType("graph");
    
    graphLeaves.forEach((leaf) => {
      const view = leaf.view as any;
      if (!view) return;

      // Find the canvas or wrapper element
      let target = view.containerEl;
      
      if (!target) {
        // Try to find it another way
        const leafEl = leaf.containerEl;
        if (leafEl) {
          target = leafEl;
        }
      }

      if (target) {
        if (this.settings.enabled) {
          target.addClass("glow-graph-enabled");
          console.log("Glow enabled on graph");
        } else {
          target.removeClass("glow-graph-enabled");
          console.log("Glow disabled on graph");
        }
      }
    });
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
          this.plugin["updateGlowState"]();
        })
      );

    new Setting(containerEl)
      .setName("Glow Intensity")
      .setDesc("Adjust the brightness of the glow (0.5 - 2)")
      .addSlider((slider) =>
        slider
          .setLimits(0.5, 2, 0.1)
          .setValue(this.plugin.settings.glowIntensity)
          .onChange(async (value) => {
            this.plugin.settings.glowIntensity = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Glow Color")
      .setDesc("Choose the glow color")
      .addColorPicker((colorPicker) =>
        colorPicker.setValue(this.plugin.settings.glowColor).onChange(async (value) => {
          this.plugin.settings.glowColor = value;
          await this.plugin.saveSettings();
        })
      );
  }
}
