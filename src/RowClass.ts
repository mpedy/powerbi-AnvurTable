export class RowClass {
    id: string = "";
    string_attributes: string[];
    string_values: any[];
    number_attributes: string[];
    number_values: any[];
    aggregate_attrib: string | null;
    mean_ateneo: number;
    mean_italia: number;
    trend_ateneo: "crescita verde" | "crescita rossa" | "decrescita verde" | "decrescita rossa" | "altalenante crescente" | "altalenante decrescente" | "stabile" | null = null;
    trend_italia: "crescita verde" | "crescita rossa" | "decrescita verde" | "decrescita rossa" | "altalenante crescente" | "altalenante decrescente" | "stabile" | null = null;
    performance_rule: "superior" | "inferior" = "superior";
    performance_color: "green" | "red" | "yellow" | null = null;
    indicatore: string | null = null;
    indicatore_nome_lungo: string | null = null;
    debugging_info: any[] = [];
    values: any = {};
    test_values: any = {};
    constructor(public attribs: string[] | null = null) {
        this.string_attributes = attribs || [];
        this.number_attributes = [];
        this.string_values = [];
        this.number_values = [];
        this.aggregate_attrib = null;
        this.mean_ateneo = 0;
        this.mean_italia = 0;
    }
    getID(): string {
        if (!this.id) {
            throw new Error("ID not set");
        }
        return this.id;
    }
    setIndicatore(indicatore: string) {
        this.indicatore = indicatore.split("-")[0];
        this.indicatore_nome_lungo = indicatore;
        if (["iC27", "iC28"].indexOf(this.indicatore) !== -1) {
            this.performance_rule = "inferior";
        }
    }
    doComputations() {
        this.computeMeanAteneo();
        this.computeTrend();
    }
    computeTrend() {
        if (this.number_values.length != 6) {
            throw new Error("Not correct number values to calculate trend");
        }
        var u_ateneo = this.number_values[0]; // Ultimo
        var p_ateneo = this.number_values[1]; // Penultimo
        var t_ateneo = this.number_values[2]; // Terzultimo
        this.trend_ateneo = this.computeTrendHelper(u_ateneo, p_ateneo, t_ateneo);
        var u_italia = this.number_values[3]; // Ultimo
        var p_italia = this.number_values[4]; // Penultimo
        var t_italia = this.number_values[5]; // Terzultimo
        this.trend_italia = this.computeTrendHelper(u_italia, p_italia, t_italia);
    }
    computeTrendHelper(u: number, p: number, t: number): "crescita verde" | "crescita rossa" | "decrescita verde" | "decrescita rossa" | "altalenante crescente" | "altalenante decrescente" | "stabile" {
        if (!p) {
            this.debugging_info.push("Penultimo valore è zero, non posso calcolare trend, imposto a stabile");
            return "stabile";
        }
        if (!t) {
            if (u >= p) {
                return this.performance_rule === "superior" ? "crescita verde" : "crescita rossa";
            } else {
                return this.performance_rule === "superior" ? "decrescita rossa" : "decrescita verde";
            }
        }
        if (u > p && p > t) {
            return this.performance_rule === "superior" ? "crescita verde" : "crescita rossa";
        } else if (u < p && p < t) {
            return this.performance_rule === "superior" ? "decrescita rossa" : "decrescita verde";
        } else if (u > p && p < t) {
            return this.performance_rule === "superior" ? "altalenante crescente" : "altalenante decrescente";
        } else if (u < p && p > t) {
            return this.performance_rule === "superior" ? "altalenante decrescente" : "altalenante crescente";
        }
        return "stabile";
    }
    computeMeanAteneo() {
        if (this.number_values.length < 3) {
            throw new Error("Not enough number values to calculate mean ateneo");
        }
        var sum = 0;
        var count = 0;
        for (let i = 0; i < 3; i++) {
            if (this.number_values[i] != null) {
                sum += this.number_values[i];
                count++;
            }
        }
        this.mean_ateneo = count > 0 ? sum / count : 0;
    }
    computeMeanItalia() {
        if (this.number_values.length < 6) {
            throw new Error("Not enough number values to calculate mean italia");
        }
        var sum = 0;
        var count = 0;
        for (let i = 3; i < 6; i++) {
            if (this.number_values[i] != null) {
                sum += this.number_values[i];
                count++;
            }
        }
        this.mean_italia = count > 0 ? sum / count : 0;
    }
    setAggregateAttrib(attrib: string) {
        if (this.string_attributes.indexOf(attrib) == -1) {
            throw new Error("Aggregate attribute must be one of the string attributes");
        }
        this.aggregate_attrib = attrib;
    }
    getValue(key: string): string | number {
        if (this.string_attributes.indexOf(key) == -1 && this.number_attributes.indexOf(key) == -1) {
            throw new Error("Key not found in string_attributes or number_attributes");
        }
        if (this.string_values == null && this.number_values == null) {
            throw new Error("Values not set");
        }
        if (this.string_attributes.indexOf(key) == -1) {
            return this.number_values[this.number_attributes.indexOf(key)];
        }
        return this.string_values[this.string_attributes.indexOf(key)];
    }
    setStringValue(key: string, value: string | number) {

        if (this.string_attributes.indexOf(key) == -1) {
            this.string_attributes.push(key);
            this.string_values.push(value);
        } else {
            this.string_values[this.string_attributes.indexOf(key)] = value;
        }
    }
    setNumberValue(key: string, value: string | number) {
        if (this.number_attributes.indexOf(key) == -1) {
            this.number_attributes.push(key);
            this.number_values.push(value);
        } else {
            this.number_values[this.number_attributes.indexOf(key)] = value;
        }
    }
    getClass(): string {
        if (this.string_values.length == 0) {
            throw new Error("String values not set");
        }
        return this.string_values[1]; // Assuming "Classe" is at index 1
    }
    getIndicatore(): string {
        if (this.string_values.length == 0) {
            throw new Error("String values not set");
        }
        return this.string_values[0]; // Assuming "Indicatore" is at index 0
    }
    exportAsObject(columns: string[] | null = null): any {
        if (columns == null) {
            return {
                "ID": this.getID(),
                "Classe": this.string_values[1],
                "Corso": this.string_values[2],
                "Comune": this.string_values[3],
                "Indicatore": this.string_values[0],
                "Ultimo AS": this.number_values[0],
                "Trend": this.trend_ateneo,
                "Media triennio": this.mean_ateneo,
                "Performance media triennio": this.performance_color,
                "Ultimo AS Italia": this.number_values[3],
                "Trend Italia": this.trend_italia,
                "Media triennio Italia": this.mean_italia,
                "Performance rule": this.performance_rule,
                "values": {
                    [`${this.string_values[0]}`]: {
                        "Ultimo AS": this.number_values[0],
                        "Trend": this.trend_ateneo,
                        "Media triennio": this.mean_ateneo,
                        "Performance media triennio": this.performance_color,
                        "Ultimo AS Italia": this.number_values[3],
                        "Trend Italia": this.trend_italia,
                        "Media triennio Italia": this.mean_italia,
                        "Performance rule": this.performance_rule,
                        "Last year header": this.string_values[2]
                    }
                }
                //...this.string_attributes.reduce((acc, attr, index) => ({ ...acc, [attr]: this.string_values[index] }), {}),
                //...this.number_attributes.reduce((acc, attr, index) => ({ ...acc, [attr]: this.number_values[index] }), {})
            }
        }
        var result: any = {};
        for (let i = 0; i < columns.length; i++) {
            if (this.string_attributes.indexOf(columns[i]) !== -1) {
                result[columns[i]] = this.string_values[this.string_attributes.indexOf(columns[i])];
            } else if (this.number_attributes.indexOf(columns[i]) !== -1) {
                result[columns[i]] = this.number_values[this.number_attributes.indexOf(columns[i])];
            }
            result["ID"] = this.getID();
            result["Ultimo AS"] = this.number_values[0];
            result["Trend"] = this.trend_ateneo;
            result["Media triennio"] = this.mean_ateneo;
            result["Performance media triennio"] = this.performance_color;
            result["Ultimo AS Italia"] = this.number_values[3];
            result["Trend Italia"] = this.trend_italia;
            result["Media triennio Italia"] = this.mean_italia;
            result["Performance rule"] = this.performance_rule;
            result["Indicatore"] = this.string_values[0];
            result["values"] = {
                [`${this.string_values[0]}`]: {
                    "Ultimo AS": this.number_values[0],
                    "Trend": this.trend_ateneo,
                    "Media triennio": this.mean_ateneo,
                    "Performance media triennio": this.performance_color,
                    "Ultimo AS Italia": this.number_values[3],
                    "Trend Italia": this.trend_italia,
                    "Media triennio Italia": this.mean_italia,
                    "Performance rule": this.performance_rule,
                    "Last year header": this.string_values[2]
                }
            }
        }
        return result;
    }
}

export class RowClassManager {
    rows: RowClass[];
    checked: boolean = false;
    columns: string[] = [];
    indicators: string[] = [];
    _columns: any[] = [];
    UniGeOrdering: boolean = false;
    constructor(rows: RowClass[] | null = null) {
        if (rows == null) {
            this.rows = [];
        } else {
            this.rows = rows;
        }
    }
    setOrderingByUnige(orderByUnige: boolean) {
        this.UniGeOrdering = orderByUnige;
    }
    setColumns(columns: string[]) {
        columns.shift(); // Il primo elemento è "Indicatore"
        columns.splice(1, 1); // Rimuovo "Intestazione ultimo anno"
        columns.splice(1, 1); // Rimuovo "Sezione indicatori"
        this.columns = columns;
    }
    setIndicators(indicators: string[]) {
        this.indicators = indicators;
    }
    appendRow(row: RowClass) {
        this.rows.push(row);
    }
    setRows(rows: RowClass[]) {
        this.rows = rows;
    }
    sortRowsByClass() {
        /**
         * Interessante funzione:
         *
const sortBy = (array, getter) => {
  return [...array].sort((a, b) => {
    const criteriaA = getter(a);
    const criteriaB = getter(b);

    for (let i = 0; i < criteriaA.length; i++) {
      const valA = criteriaA[i];
      const valB = criteriaB[i];

      // Se sono stringhe, usiamo localeCompare
      if (typeof valA === 'string' && typeof valB === 'string') {
        const cmp = valA.localeCompare(valB);
        if (cmp !== 0) return cmp;
      }
      // Altrimenti usiamo il confronto classico (per numeri o date)
      else if (valA !== valB) {
        return valA < valB ? -1 : 1;
      }
    }
    return 0;
  });
};

da usare con:

const items = [
  { nome: "Mario", cognome: "Rossi", citta: "Roma" },
  { nome: "Anna", cognome: "Verdi", citta: "Milano" },
  { nome: "Luca", cognome: "Bianchi", citta: "Roma" }
];

const ordinati = sortBy(items, item => [item.citta, item.cognome]);

console.log(ordinati);
/*
Risultato:
1. Anna Verdi (Milano)
2. Luca Bianchi (Roma) -> B viene prima di R
3. Mario Rossi (Roma)
*/
        this.rows.sort((a, b) => {
            let classA = a.string_values[1]; // Assuming "Classe" is at index 1
            let classB = b.string_values[1];
            let triennaleA = classA.toLowerCase().startsWith("l-")>=0 || classA.toLowerCase().startsWith("l/") >= 0;
            let triennaleB = classB.toLowerCase().startsWith("l-")>=0 || classB.toLowerCase().startsWith("l/") >= 0;
            //let ateneoA = a.string_values[4];
            //let ateneoB = b.string_values[4];
            if(classA !== classB){
                if(triennaleA){
                    return 1;
                }
                if(triennaleB){
                    return -1;
                }
            }
            // Ateneo Genova sempre in cima
            /*if( ateneoA.toLowerCase().indexOf("genova") >= 0){
                return -1;
            }
            if ( ateneoB.toLowerCase().indexOf("genova") >= 0){
                return 1;
            }*/
            return 0;
        });
        if(this.UniGeOrdering){
            let classes_sorted = Array.from(new Set(this._columns[1].values)).sort((a : any, b : any) => {
                    if(a.toLowerCase().startsWith("l-") || a.toLowerCase().startsWith("l/")){
                        return -1;
                    }
                    if(b.toLowerCase().startsWith("l-") || b.toLowerCase().startsWith("l/")){
                        return 1;
                    }
                    return 0;
            })
            let temp_rows = this.rows;
            this.rows = [];
            for(let c of classes_sorted){
                let rows_of_class = temp_rows.filter(r => r.string_values[1] == c);
                rows_of_class.sort((a, b) => {
                    let ateneoA = a.string_values[4];
                    let ateneoB = b.string_values[4];
                    if(ateneoA.toLowerCase().indexOf("genova") >= 0){
                        return -1;
                    }
                    if (ateneoB.toLowerCase().indexOf("genova") >= 0){
                        return 1;
                    }
                    return ateneoA.localeCompare(ateneoB);
                });
                this.rows.push(...rows_of_class);
            }
        }
    }
    generateAllRowsIDs() {
        for (let r of this.rows) {
            let id = "";
            for (let col_index = 0; col_index < this.columns.length; col_index++)
                id += r.getValue(this.columns[col_index]) + " - ";
            r.id = id.slice(0, -3); // Rimuovo l'ultimo " - "
        }
    }
    compactRowsByClass() {
        this.rows = Object.values(this.rows.reduce((acc: any, row) => {
            if (!acc[row.getID()]) {
                acc[row.getID()] = row;
                acc[row.getID()].values = row.exportAsObject(this.columns).values;
            }
            acc[row.getID()].values = { ...acc[row.getID()].values, ...row.exportAsObject(this.columns).values };
            return acc;
        }, {}));
        console.log("ROWS AFTER COMPACTING: ", this.rows);
    }
    /*generateAllIDs() {
        for (let row of this.rows) {
            row.setID(row.getClass()+" - "+row.getNomeCorso()+" - "+row.getComune());
        }
    }*/
    getAllClasses(): string[] {
        if (this.rows == null) {
            throw new Error("Rows not set");
        }
        return this.rows.map(r => r.string_values[1]).filter((a, index, arr) => arr.indexOf(a) == index) as string[];
    }
    computePerformance() {
        if (this.rows == null) {
            throw new Error("Rows not set");
        }
        this.sortRowsByClass();
        this.generateAllRowsIDs();
        //this.generateAllIDs();
        if (!this.checked) {
            this.checkAllIndicatorsPresent();
        }
        for (let r of this.rows) {
            if (r.mean_ateneo >= 0.8 * r.mean_italia) {
                r.performance_color = r.performance_rule == "superior" ? "green" : "red";
            } else {
                r.performance_color = r.performance_rule == "superior" ? "red" : "green";
            }
        }
        this.compactRowsByClass();
    }
    checkAllIndicatorsPresent() {
        if (this.rows == null) {
            throw new Error("Rows not set");
        }
        try {
            var all_classes = (this.rows.map(r => r.string_values[1]).filter((a, index, arr) => arr.indexOf(a) == index) as string[]);
            var all_indicators = (this.rows.map(r => r.string_values[0]).filter((a, index, arr) => arr.indexOf(a) == index) as string[]);
            for (let c of all_classes) {
                for (let indic of all_indicators) {
                    var rows_of_class = this.rows.filter(r => r.string_values[1] == c && r.string_values[0] == indic);
                    for (let number_index = 3; number_index <= 5; number_index++) {
                        let vl = rows_of_class.find(r => r.number_values[number_index] != null)?.number_values[number_index] ?? 0;
                        let empty_rows_values = rows_of_class.filter(r => r.number_values[number_index] == null);
                        for (let r of empty_rows_values) {
                            if (r.number_values[number_index] == null) {
                                r.number_values[number_index] = vl;
                            }
                        }
                    }
                }
            }
            for (let r of this.rows) {
                r.computeMeanItalia();
            }
            this.checked = true;
        } catch (e) {
            console.error("Error computing performance: ", e);
            throw e;
        }
    }
}