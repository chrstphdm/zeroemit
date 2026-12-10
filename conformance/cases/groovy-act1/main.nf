def total(reading) {
    return reading.pollutants.values().sum() ?: 0
}

def label(n) {
    if (n > 10) {
        return 'high'
    }
    'low'
}

def twice(n) {
    return label(n * 2)
}

workflow {
    def p = [oil: 42, metals: 0, solvents: null]
    println('oil' in p)
    println('metals' in p)
    println('solvents' in p)
    println('forever' in p)
    println('A02' in ['A01', 'A02'])
    println(3 in [1, 2])
    println(!('oil' in p))
    println([42, 8].sum())
    println([].sum())
    println([5].sum())
    println(total([pollutants: [oil: 42, metals: 8]]))
    println(total([pollutants: [:]]))
    println(label(3))
    println(label(30))
    println(twice(6))
    def rs = [[tile: 'B01', zone: 'B'], [tile: 'A01', zone: 'A'], [tile: 'B02', zone: 'B']]
    def byZone = rs.groupBy { r -> r.zone }
    println(byZone)
    println(byZone.keySet())
    byZone.each { zone, list -> println("${zone}: ${list.collect { r -> r.tile }.join(' ')}") }
    println([1, 2, 3].groupBy { n -> n % 2 == 0 })
    println([:])
    println([:].size())
    [a: 1, b: 2].each { k, v -> println("${k}=${v}") }
}
