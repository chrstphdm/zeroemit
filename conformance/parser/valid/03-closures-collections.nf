def isPolluted(reading, threshold) {
    return reading.pollutants.values().any { c -> c >= threshold }
}

workflow {
    def tiles = [
        [tile: 'A01', oil: 42],
        [tile: 'A02', oil: 3],
        [tile: 'B01', oil: 12]
    ]
    tiles.each { t -> println(t.tile) }
    def names = tiles.collect { t -> t.tile.toLowerCase() }
    def dirty = tiles.findAll { t -> t.oil > 5 }
    def first = tiles.find { t -> t.oil < 5 }
    def sum = tiles.inject(0) { acc, t -> acc + t.oil }
    def byZone = tiles.groupBy { t -> t.tile[0] }
    def sorted = tiles.sort { a, b -> a.oil <=> b.oil }
    def pairs = [['A01', 1], ['A02', 2]].collect { id, v -> "${id}=${v}" }
    def parts = 'A01,A02'.split(',')
    def words = 'a b  c'.tokenize(' ')
    println(names.join(', ') + dirty.size() + first + sum + byZone.keySet() + sorted.first() + pairs + parts.size() + words.last())
    println(isPolluted([pollutants: [oil: 9]], 5))
}
