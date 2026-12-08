workflow {
    channel.fromPath('map/terrain.csv')
        .splitCsv(header: true)
        .map { row -> [row.tile, row.terrain }
        .view()
}
