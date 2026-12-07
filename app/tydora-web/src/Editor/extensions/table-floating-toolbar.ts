import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";

export const TableFloatingToolbar = Extension.create({
  name: "tableFloatingToolbar",

  addProseMirrorPlugins() {
    const plugin = new Plugin({
      key: new PluginKey("tableFloatingToolbar"),

      state: {
        init: () => ({ inTable: false }),
        apply: (tr, prev) => {
          if (!tr.docChanged && !tr.selectionSet) return prev;
          const { $from } = tr.selection;
          let inTable = false;
          for (let depth = $from.depth; depth >= 0; depth--) {
            if ($from.node(depth).type.name === "table") {
              inTable = true;
              break;
            }
          }
          return { inTable };
        },
      },

      props: {
        handleDOMEvents: {
          click: (view, event) => {
            const target = event.target as HTMLElement;
            const table = target.closest("table");
            if (table) {
              const customEvent = new CustomEvent("table-toolbar-show", {
                // 带上 view：分屏时同一个 window 里有多个编辑器实例，
                // 只有事件来源窗格应当响应，否则会弹出多个浮层
                detail: { table, view },
                bubbles: true,
              });
              target.dispatchEvent(customEvent);
            }
            return false;
          },
        },
      },

      view: (editorView) => {
        let prevInTable = !!plugin.getState(editorView.state)?.inTable;
        return {
          update: (view) => {
            const inTable = !!plugin.getState(view.state)?.inTable;
            // 仅在「离开表格」的那一次事务广播，避免任意事务误关其它窗格的浮层
            if (prevInTable && !inTable) {
              window.dispatchEvent(new CustomEvent("table-toolbar-hide", { detail: { view } }));
            }
            prevInTable = inTable;
          },
        };
      },
    });

    return [plugin];
  },
});
