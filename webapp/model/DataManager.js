sap.ui.define([], function () {
    "use strict";

    return class DataManager {
        constructor() {
            this.data = [];
        }

        create(item) {
            item.id = this.data.length ? this.data[this.data.length - 1].id + 1 : 1; // Assign a unique ID
            this.data.push(item);
        }

        read() {
            return this.data;
        }

        update(id, updatedItem) {
            const index = this.data.findIndex(item => item.id === id);
            if (index !== -1) {
                this.data[index] = { ...this.data[index], ...updatedItem };
            }
        }

        delete(id) {
            this.data = this.data.filter(item => item.id !== id);
        }
    };
});
