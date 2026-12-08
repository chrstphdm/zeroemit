workflow {
    def tile = [id: 'A01', oil: 42]
    println('plain')
    println(tile)
    println("tile ${tile.id} has ${tile.oil} oil, ${tile['oil'] * 2} doubled")
    println([tile.id, tile.oil > 40, tile.missing])
    println('no ${interpolation}')
}
