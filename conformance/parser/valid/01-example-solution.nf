workflow {
    terrain = channel.fromPath('map/terrain.csv')
        .splitCsv(header: true)
        .map { row -> [row.tile, row.terrain] }
    tiles = channel.fromPath('map/tiles/*.json')
        .map { f -> [f.baseName, f] }
    terrain.join(tiles).view()
}
