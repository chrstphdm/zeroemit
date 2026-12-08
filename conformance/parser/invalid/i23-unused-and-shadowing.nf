def describe(tile, unused) {
    return tile
}

def quiet(_ignored) {
    return 1
}

workflow {
    def tiles = ['A01', 'A02']
    def total = 0
    tiles.each { t, extra -> println(t) }
    tiles.each { tiles -> println(tiles) }
    println(describe('A01', 2) + quiet(3) + total)
}
