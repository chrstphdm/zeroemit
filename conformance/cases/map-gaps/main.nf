workflow {
    def m = [a: 1, b: 2, c: 3, d: 2]
    println m.collectEntries { k, v -> [(k.toUpperCase()): v * 10] }
    println m.collectEntries { e -> [(e.key): e.value + 1] }
    println m.collectEntries { k, v -> [k, v] }
    println m.collectEntries { k, v -> [(v): k] }
    println m.count { _k, v -> v == 2 }
    println m.count { e -> e.value > 1 }
    println m.groupBy { _k, v -> v }
    println m.groupBy { e -> e.value % 2 }
    println m.findResults { k, v -> v > 1 ? k : null }
    println m.findResults { e -> e.value > 1 ? e.key : null }
    println m.findResults { _k, v -> v }
    println m.inject(0) { acc, e -> acc + e.value }
    println ([:].collectEntries { _k, v -> [v, v] })
    println ([:].count { _k, _v -> true })
    println ([:].groupBy { _k, v -> v })
}
