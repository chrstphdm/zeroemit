workflow {
    branches = channel.fromPath('map/branches.csv')
        .splitCsv(header: true)
        .map { row -> [row.tile, row.branch] }
    samples = channel.fromPath('map/samples.csv')
        .splitCsv(header: true)
        .map { row -> [row.tile, row.forever] }
    branches.mix(samples).view()
}
