/*
*  Power BI Visual CLI
*
*  Copyright (c) Microsoft Corporation
*  All rights reserved.
*  MIT License
*
*  Permission is hereby granted, free of charge, to any person obtaining a copy
*  of this software and associated documentation files (the ""Software""), to deal
*  in the Software without restriction, including without limitation the rights
*  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
*  copies of the Software, and to permit persons to whom the Software is
*  furnished to do so, subject to the following conditions:
*
*  The above copyright notice and this permission notice shall be included in
*  all copies or substantial portions of the Software.
*
*  THE SOFTWARE IS PROVIDED *AS IS*, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
*  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
*  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
*  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
*  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
*  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
*  THE SOFTWARE.
*/
"use strict";

import "./../style/visual.less";
import powerbi from "powerbi-visuals-api";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import { VisualSettings } from "./settings";
import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import FormattingModel = powerbi.visuals.FormattingModel;
import ISelectionManager = powerbi.extensibility.ISelectionManager;
import DataView = powerbi.DataView;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import * as d3 from "d3";
import { image } from "./unige_image";
import { RowClass, RowClassManager } from "./RowClass";


type Selection<T extends d3.BaseType> = d3.Selection<T, any, any, any>;

export class Visual implements IVisual {
    private host: IVisualHost;
    private root: Selection<HTMLElement>;
    private svg: Selection<SVGElement>;
    private width: number = 0;
    private height: number = 0;
    private margin = { top: 30, right: 100, bottom: 50 + 120, left: 30, xAxistop: 15 };
    private options!: VisualUpdateOptions;
    private selectionManager: ISelectionManager;
    private visualSettings!: VisualSettings;
    private formattingSettingsService: FormattingSettingsService;
    private heightSVG: number = 0;
    private columns: powerbi.DataViewCategoryColumn[] = [];
    private values!: powerbi.DataViewValueColumns;
    private container!: d3.Selection<HTMLDivElement, any, any, any>;
    private all_indicators: string[];
    private all_indicators_sections: string[] = [];
    private ind_section_objs: any = {};
    private ind_section_objs_keys: string[];

    constructor(options: VisualConstructorOptions) {
        this.host = options.host;
        this.formattingSettingsService = new FormattingSettingsService();
        this.root = d3.select(options.element);
        this.svg = d3.select(options.element).append('svg');
        this.selectionManager = this.host.createSelectionManager();
        this.all_indicators = [];
    }

    public getTextWidth(text: string, font?: any) {
        // Crea un elemento span temporaneo
        const span = document.createElement("span");
        span.style.visibility = "hidden";
        span.style.position = "absolute";
        span.style.whiteSpace = "nowrap"; // Impedisce il testo a capo
        if (font !== undefined) {
            span.style.font = font; // Imposta lo stile del font come l'elemento originale
        }
        span.innerText = text;

        // Aggiungi lo span al documento per misurarne la larghezza
        document.body.appendChild(span);
        const width = span.offsetWidth;

        // Rimuovi lo span dal DOM
        document.body.removeChild(span);

        return width;
    }

    public getFormattingModel(): FormattingModel {
        return this.formattingSettingsService.buildFormattingModel(this.visualSettings);
    }

    public setMarginAndDims() {
        if (this.visualSettings.stile.showLogo.value == false) {
            this.margin.right = 0;
        } else {
            this.margin.right = 100;
        }
        this.width = this.options.viewport.width - this.margin.left - this.margin.right;
        this.height = this.options.viewport.height - this.margin.top - this.margin.bottom;
    }

    public adjustVisualSettings() {
        this.visualSettings.stile.showTrendByCdS.visible = this.visualSettings.stile.showTrend.value
        this.visualSettings.stile.logoSize.visible = this.visualSettings.stile.showLogo.value;
    }

    public update(options: VisualUpdateOptions) {
        try {
            Object.prototype["keys"] = function () {
                return Object.keys(this)
            }
            this.options = options
            this.visualSettings = this.formattingSettingsService.populateFormattingSettingsModel(VisualSettings, options.dataViews[0]);
            this.adjustVisualSettings()
            this.setMarginAndDims();

            // Pulisci tutti gli elementi
            this.svg.selectAll("*").remove()
            let dataView: DataView = options.dataViews[0];

            // Creazione della tabella
            this.heightSVG = 80;
            this.root.selectAll("*").remove();
            this.container = this.root.append("div").style("width", "100%").style("height", "100%").style("display", "flex").style("flex-direction", "column")
            if (this.visualSettings.stile.showLogo.value == true) {
                this.svg = this.container.append("svg").style("width", "100%").style("height", this.heightSVG + "px").style("border-bottom", "1px solid black").style("box-sizing", "border-box").style("margin-bottom", "10px")
                this.svg
                    .append("image")
                    .attr("xlink:href", "data:image/png;base64," + image)
                    .attr("x", this.width - 70)  // Posizione X dell'immagine
                    .attr("y", 0)  // Posizione Y dell'immagine
                    //.attr("height", this.heightSVG)
                    //.attr("width",this.heightSVG*1.66)
                    .attr("width", this.visualSettings.stile.logoSize.value ? this.visualSettings.stile.logoSize.value : 300)  // Larghezza dell'immagine
                    .attr("height", this.visualSettings.stile.logoSize.value ? this.visualSettings.stile.logoSize.value / 4 : 75);  // Altezza dell'immagine
            }
            /*if (this.visualSettings.stile.showSyntTotalTable.value == true) {
                let div = this.container.append("div").style("width", "100%").style("display", "flex").style("justify-content", "right")
                this.synTable = div.append("div").style("text-align", "right").style("display", "flex").style("justify-content", "right").style("padding-right", "20px").append("table").style("border-collapse", "collapse").attr("class", "syntable")
            }*/
            let table = this.container.append("div").attr("class", "table-container").style("height", this.visualSettings.stile.showLogo.value == true ? "calc(100% - " + this.heightSVG + "px)" : "100%").style("overflow-y", "scroll").append("table")
                .style("border-collapse", "collapse")
                .style("width", "100%")
                .style("height", "100%")

            // Creazione dell'header della tabella
            let thead = table.append("thead")
            let thead_tr = thead.append("tr");
            if(this.visualSettings.stile.setTableParentZoom.value != 1){
                d3.select(table.node()!.parentNode as any).style("zoom", (this.visualSettings.stile.setTableParentZoom.value+100)/200);
            }
            /**
             * 0     : indicatore ANVUR
             * 1     : codice della classe
             * 2     : intestazione ultimo anno
             * 3...  : eventuali altri attributi del corso di studio
             */
            this.columns = (dataView.categorical?.categories as powerbi.DataViewCategoryColumn[])
            console.log("THIS COLUMNS", this.columns)
            this.all_indicators = this.columns[0].values.filter((v, i, a) => a.indexOf(v) === i) as string[]
            this.all_indicators_sections = this.columns[3].values.filter((v, i, a) => a.indexOf(v) === i) as string[]


            /**
             * 0 : Indicatore ATENEO ultimo anno
             * 1 : Indicatore ATENEO penultimo anno
             * 2 : Indicatore ATENEO terzultimo anno
             * 3 : Indicatore ITALIA ultimo anno
             * 4 : Indicatore ITALIA penultimo anno
             * 5 : Indicatore ITALIA terzultimo anno
             */
            this.values = (dataView.categorical?.values as powerbi.DataViewValueColumns)
            console.log("THIS VALUES", this.values)
            const rowClassManager = new RowClassManager();
            rowClassManager.setColumns(this.columns.map(c => c.source.displayName));
            rowClassManager._columns = this.columns;
            rowClassManager.setIndicators(this.all_indicators);
            for (let i = 0; i < this.values[0].values.length; i++) {
                let rowClass = new RowClass();
                for (let col of this.columns) {
                    rowClass.test_values[col.source.displayName] = col.values[i];
                    rowClass.setStringValue(col.source.displayName, col.values[i] as (string | number));
                    if (col.source.displayName.toLowerCase().trim() == "indicatore") {
                        rowClass.setIndicatore((col.values[i] as string));
                    }
                }
                for (let val of this.values) {
                    rowClass.setNumberValue(val.source.displayName, val.values[i] as number);
                    rowClass.test_values[val.source.displayName] = val.values[i];
                }
                rowClass.doComputations();
                rowClassManager.appendRow(rowClass);
            }
            rowClassManager.setOrderingByUnige(this.visualSettings.stile.orderByUniGe.value);
            this.ind_section_objs = rowClassManager.rows.map(r => [r.string_values[3], r.string_values[0]]).reduce((acc, [key, value]) => {
                if(!acc[key]){
                    acc[key] = []
                }
                if(acc[key].indexOf(value)<0){
                    acc[key].push(value);
                }
                return acc;
            }, {})
            this.ind_section_objs_keys = Object.keys(this.ind_section_objs).sort((a,b)=> a<b ? -1 : a>b ? 1 : 0)
            for(let key of Object.keys(this.ind_section_objs)){
                this.ind_section_objs[key].sort((a,b)=>{
                    if(a<b){
                        return -1;
                    }else if(a>b){
                        return 1;
                    }else{
                        return 0;
                    }
                })
            }
            rowClassManager.computePerformance();

            // Generazione del THEAD
            for (let i = 1; i < this.columns.length; i++) {
                // Devo skippare il valore 2 per l'intestazione dell'ultimo anno e 3 per la sezione degli indicatori
                if (i == 2 || i == 3) continue;

                /** Rowspan è 3 perché ho: 
                 * 
                 * 1- la sezione degli indicatori
                 * 2- gli indicatori stessi
                 * 3- "ultimo valore", "trend" e "media triennio"
                 */
                thead_tr.append("th").text(this.columns[i].source.displayName as string).attr("class", "cell header").attr("rowspan", 3)
            }
            debugger;
            for (let key of this.ind_section_objs_keys) {
                let th = thead_tr.append("th")
                th.attr("class", "cell header colspan indicatore sezione_indicatore");
                th.html(key);
                /** Moltiplicato il colspan per 3 poiché ho 3 valori:
                 * 
                 * 1- Ultimo valore
                 * 2- Trend
                 * 3- Media triennio
                */
                th.attr("colspan", this.ind_section_objs[key].length * 3);
            }
            thead_tr = thead.append("tr");
            for(let k_indicator of this.ind_section_objs_keys){
                for (let i = 0; i < this.ind_section_objs[k_indicator].length; i++) {
                    let th = thead_tr.append("th")
                    th.attr("class", "cell header colspan indicatore");
                    th.html(this.ind_section_objs[k_indicator][i].split("-")[0] + "<br><span style='font-size: 12px;'>" + this.ind_section_objs[k_indicator][i].split("-")[1] + "</span>");
                    th.attr("colspan", 3);
                    //thead_tr.append("th").text(this.all_indicators[i]).attr("class", "cell header indicatore")
                }
            }
            thead_tr = thead.append("tr");
            for(let k_indicator of this.ind_section_objs_keys){
                for (let i = 0; i < this.ind_section_objs[k_indicator].length; i++) {
                    let last_year_header = rowClassManager.rows.filter(r => r.values.keys().indexOf(this.ind_section_objs[k_indicator][i]) >= 0)[0]?.values[this.ind_section_objs[k_indicator][i]]["Last year header"] ?? "A.S. NON SPECIFICATO"
                    if (last_year_header.includes("A.2")) {
                        last_year_header = last_year_header.replace("A.2", "A. 2");
                    } else if (last_year_header.includes("S.2")) {
                        last_year_header = last_year_header.replace("S.2", "S. 2");
                    }
                    //thead_tr.append("th").text("A.S. 2024").attr("class", "cell header subtitles")
                    thead_tr.append("th").text(last_year_header).attr("class", "cell header subtitles")
                    thead_tr.append("th").text("Trend").attr("class", "cell header subtitles")
                    thead_tr.append("th").text("Media Triennio").attr("class", "cell header subtitles")
                }
            }

            // Generazione del TBODY
            var tbody = table.append("tbody");
            for (let class_name of rowClassManager.getAllClasses()) {
                // Prendo le righe aggregate per classe
                let rows = rowClassManager.rows.filter(r => r.getClass() == class_name)
                let row: any;
                for (let row_index = 0; row_index < rows.length; row_index++) {
                    row = rows[row_index]
                    let tr = tbody.append("tr");
                    let rowspan = rows.length + 1
                    for (let col = (row_index == 0 ? 1 : 2); col < this.columns.length; col++) {
                        // Devo skippare la colonna dell'intestazione dell'ultimo anno
                        /*if(this.columns[col].source.displayName == "Intestazione indicatore GE ultimo anno"){
                            continue;
                        }*/
                        if (this.columns[col].source.displayName.toLowerCase().includes("intestazione")) {
                            continue;
                        }
                        if (this.columns[col].source.displayName.toLowerCase().includes("sezione indicatori")) {
                            continue;
                        }
                        if (col == 1) {
                            tr.append("td").text(row.exportAsObject(rowClassManager.columns)[this.columns[col].source.displayName]).attr("class", "cell value rowspan").attr("rowspan", rowspan)
                        } else {
                            tr.append("td").text(row.exportAsObject(rowClassManager.columns)[this.columns[col].source.displayName]).attr("class", "cell value string col" + col)
                        }
                    }
                    for (let k_indicatore of this.ind_section_objs_keys) {
                        for(let indicatore of this.ind_section_objs[k_indicatore]){
                            let rowValues = row.values[indicatore] ?? { "Ultimo AS": null, "Trend": "mancante", "Media triennio": null, "Ultimo AS Italia": null, "Trend Italia": "mancante", "Media triennio Italia": null }
                            tr.append("td").text(d3.format(".2f")(rowValues["Ultimo AS"])).attr("class", "cell value")
                            tr.append("td")/*.text(rowValues["Trend"])*/.attr("class", "cell value " + rowValues["Trend"].toLowerCase().replace(/ /g, "_"))
                            tr.append("td").text(d3.format(".2f")(rowValues["Media triennio"])).attr("class", "cell value").attr("performance", rowValues["Performance media triennio"])
                        }
                    }
                }
                let tr = tbody.append("tr");
                // -1 per la colonna intestazione indicatori
                // -1 per la colonna sezione indicatori
                tr.append("td").attr("colspan", this.columns.length - 2 - 1 - 1).attr("class", "cell separator italia").text("MEDIA ITALIA")
                for(let k_indicator of this.ind_section_objs_keys){
                    for (let indicatore of this.ind_section_objs[k_indicator]) {
                        let rowValues = row.values[indicatore] ?? { "Ultimo AS": null, "Trend": "mancante", "Media triennio": null, "Ultimo AS Italia": null, "Trend Italia": "mancante", "Media triennio Italia": null }
                        tr.append("td").text(d3.format(".2f")(rowValues["Ultimo AS Italia"])).attr("class", "cell value italia")
                        tr.append("td")/*.text(rowValues["Trend Italia"])*/.attr("class", "cell value italia " + rowValues["Trend Italia"].toLowerCase().replace(/ /g, "_"))
                        tr.append("td").text(d3.format(".2f")(rowValues["Media triennio Italia"])).attr("class", "cell value italia").attr("performance", "p = " + rowValues["Performance media triennio"])
                    }
                }
            }
        } catch (e) {
            console.error("ERRORE DURANTE L'UPDATE DELLA VISUAL: ", e)
            debugger;
        }
    }

    // Funzione per spezzare le etichette troppo lunghe
    private wrap(text, width) {
        text.each(function () {
            const text = d3.select(this);
            const words = text.text().split(/\s+/).reverse(); // Divide l'etichetta in parole
            const manyword = words.length;
            let word;
            let line: string[] = [];
            let lineNumber = 0;
            const lineHeight = 1.3; // Altezza della linea (em)
            const y = text.attr("y");
            const dy = parseFloat(text.attr("dy") || ".35em");
            let tspan = text.text(null).append("tspan").attr("x", 0).attr("y", y).attr("dy", dy + "em");

            // Raggruppa le parole dentro il tspan
            while ((word = words.pop())) {
                line.push(word);
                tspan.text(line.join(" "));
                if (tspan.node()!.getComputedTextLength() > width && manyword > 1) {
                    line.pop();
                    tspan.text(line.join(" "));
                    line = [word];
                    tspan = text.append("tspan").attr("x", 0).attr("y", y).attr("dy", ++lineNumber * lineHeight + dy + "em").text(word);
                }
            }
        });
    }
}